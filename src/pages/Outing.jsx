import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { callRpc } from '../lib/api';
import { format } from 'date-fns';
import { Lock, LogOut, CheckCircle, RefreshCw } from 'lucide-react';

const TOKEN_KEY = 'current_request_token';
const ADMIN_REFRESH_MS = 10000;

const Outing = () => {
    // 관리자 비밀번호는 메모리에만 보관하고, 확인은 매번 DB에서 합니다.
    const [adminPassword, setAdminPassword] = useState(null);
    const isAdmin = adminPassword !== null;
    const [password, setPassword] = useState('');
    const [showAdminLogin, setShowAdminLogin] = useState(false);

    // Current Request State
    const [currentToken, setCurrentToken] = useState(() => {
        return localStorage.getItem(TOKEN_KEY);
    });
    const [currentRequestData, setCurrentRequestData] = useState(null);

    // Form State
    const [formData, setFormData] = useState({
        studentId: '',
        name: '',
        type: '외출', // 외출 or 외박
        destination: ''
    });

    const [outings, setOutings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isFinding, setIsFinding] = useState(false);

    // Time Restriction Check
    const isTimeAllowed = () => {
        const now = new Date();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const currentTime = hours * 60 + minutes;

        // 18:00 (1080) ~ 22:55 (1375)
        return currentTime >= 1080 && currentTime <= 1375;
    };

    const saveToken = (token) => {
        if (token) {
            localStorage.setItem(TOKEN_KEY, token);
        } else {
            localStorage.removeItem(TOKEN_KEY);
        }
        setCurrentToken(token);
    };

    // Fetch current request status if a token exists
    useEffect(() => {
        localStorage.removeItem('current_request_id'); // 이전 버전에서 쓰던 값 정리
        if (!supabase || !currentToken) return;

        const fetchCurrentRequest = async () => {
            try {
                const data = await callRpc('get_outing', { p_token: currentToken });
                if (data) {
                    setCurrentRequestData(data);
                } else {
                    // Deleted by admin
                    saveToken(null);
                    setCurrentRequestData(null);
                }
            } catch (error) {
                // 통신 오류일 수 있으므로 토큰은 지우지 않습니다.
                console.error("Error fetching current request:", error);
            }
        };

        fetchCurrentRequest();
    }, [currentToken]);

    const leaveAdmin = useCallback(() => {
        setAdminPassword(null);
        setOutings([]);
        setLoading(true);
    }, []);

    // 관리자 비밀번호가 바뀐 경우 빈 목록을 보여주지 않고 관리자 모드를 해제합니다.
    const handleAdminError = useCallback((error, message) => {
        console.error("Admin request failed:", error);
        if (error.unauthorized) {
            leaveAdmin();
            alert('관리자 인증이 만료되었습니다. 다시 로그인해주세요.');
        } else if (message) {
            alert(message);
        }
    }, [leaveAdmin]);

    // Admin: Fetch all outings that are not returned yet
    const fetchStayRequests = useCallback(async () => {
        try {
            setOutings(await callRpc('admin_list_outings', { p_admin_password: adminPassword }));
            setLoading(false);
        } catch (error) {
            handleAdminError(error);
        }
    }, [adminPassword, handleAdminError]);

    useEffect(() => {
        if (!isAdmin) return;

        fetchStayRequests();
        const timer = setInterval(() => {
            if (!document.hidden) fetchStayRequests();
        }, ADMIN_REFRESH_MS);

        return () => clearInterval(timer);
    }, [isAdmin, fetchStayRequests]);


    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isSubmitting) return;

        if (!isTimeAllowed() && !isAdmin) {
            alert('신청 가능 시간이 아닙니다. (18:00 ~ 22:55)');
            return;
        }

        if (!formData.studentId || !formData.name || !formData.destination) {
            alert('모든 항목을 입력해주세요.');
            return;
        }

        setIsSubmitting(true);

        try {
            // 중복 외출 확인과 저장을 DB에서 한 번에 처리합니다.
            const { status, token, outing } = await callRpc('request_outing', {
                p_student_id: formData.studentId,
                p_name: formData.name,
                p_type: formData.type,
                p_destination: formData.destination
            });

            if (status === 'already_active') {
                alert('이미 외출 중입니다. 복귀 화면으로 이동합니다.');
            }

            saveToken(token);
            setCurrentRequestData(outing);
            setFormData({ ...formData, type: '외출', destination: '' });

            if (status === 'created') {
                alert('신청이 완료되었습니다.');
            }
        } catch (error) {
            console.error("Error adding document: ", error);
            alert(`오류가 발생했습니다: ${error.message || JSON.stringify(error)}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    // 신청한 곳과 다른 브라우저(QR, 설치한 앱 등)에서 열었을 때 자기 외출을 찾습니다.
    // 늦은 복귀나 다음 날 외박 복귀에도 써야 하므로 시간 제한을 두지 않습니다.
    const handleFind = async () => {
        if (isFinding) return;

        if (!formData.studentId.trim() || !formData.name.trim()) {
            alert('위에 교번과 성명을 입력한 뒤 다시 눌러주세요.');
            return;
        }

        setIsFinding(true);

        try {
            const found = await callRpc('find_outing', {
                p_student_id: formData.studentId,
                p_name: formData.name
            });

            if (found) {
                saveToken(found.token);
                setCurrentRequestData(found.outing);
            } else {
                alert('진행 중인 외출/외박이 없습니다.\n교번과 성명을 신청할 때와 똑같이 입력했는지 확인해주세요.');
            }
        } catch (error) {
            console.error("Error finding outing:", error);
            alert(`오류가 발생했습니다: ${error.message}`);
        } finally {
            setIsFinding(false);
        }
    };

    // Student Return Handler
    const handleReturn = async () => {
        if (!window.confirm('복귀하시겠습니까?')) return;

        try {
            const data = await callRpc('return_outing', { p_token: currentToken });

            // Update local state
            setCurrentRequestData(data);
            if (!data) saveToken(null);
            alert('복귀 처리가 완료되었습니다.');
        } catch (error) {
            console.error("Error updating document: ", error);
            alert(`오류가 발생했습니다: ${error.message}`);
        }
    };

    // Admin Return Handler
    const handleAdminReturn = async (id) => {
        try {
            await callRpc('admin_return_outing', { p_admin_password: adminPassword, p_id: id });

            // Immediately sync state by filtering out the returned item
            setOutings(prev => prev.filter(item => item.id !== id));

            // Refresh from server to ensure sync
            fetchStayRequests();
        } catch (error) {
            handleAdminError(error, '복귀 처리 중 오류가 발생했습니다.');
        }
    };

    const handleAdminLogin = async () => {
        try {
            if (await callRpc('admin_verify', { p_admin_password: password })) {
                setAdminPassword(password);
                setShowAdminLogin(false);
                setPassword('');
            } else {
                alert('비밀번호가 틀렸습니다.');
            }
        } catch (error) {
            console.error("Error verifying admin password:", error);
            alert(`오류가 발생했습니다: ${error.message}`);
        }
    };

    const handleReset = async () => {
        if (!window.confirm('정말로 모든 데이터를 초기화하시겠습니까?')) return;

        try {
            await callRpc('admin_reset_outings', { p_admin_password: adminPassword });
            alert('초기화되었습니다.');
            setOutings([]);
        } catch (error) {
            handleAdminError(error, '초기화 중 오류가 발생했습니다.');
        }
    };

    // Determine View Mode
    const isActive = currentRequestData?.status === 'active';
    const showForm = !currentToken || !isActive;

    // Check if Supabase is initialized
    if (!supabase) {
        return (
            <div className="p-6 text-center space-y-4">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-2">
                    <span className="text-3xl">⚠️</span>
                </div>
                <h2 className="text-xl font-bold text-gray-800">서비스 연결 오류</h2>
                <p className="text-gray-600">
                    데이터베이스 연결 설정이 되어있지 않습니다.<br />
                    관리자에게 문의해주세요.
                </p>
                <p className="text-xs text-gray-400 bg-gray-100 p-2 rounded">
                    Error: Supabase client not initialized.<br />
                    Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">
                    {isAdmin ? '외출/외박 관리 (관리자)' : '외출/외박 신청'}
                </h2>
                <button
                    onClick={() => isAdmin ? leaveAdmin() : setShowAdminLogin(!showAdminLogin)}
                    className={`p-2 rounded-full ${isAdmin ? 'bg-nh-blue text-white' : 'text-gray-400 hover:bg-gray-100'}`}
                >
                    <Lock size={20} />
                </button>
            </div>

            {/* Admin Login Modal/Area */}
            {showAdminLogin && !isAdmin && (
                <div className="bg-gray-100 p-4 rounded-lg flex gap-2">
                    <input
                        type="password"
                        placeholder="관리자 비밀번호"
                        className="flex-1 p-2 border rounded"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                        onClick={handleAdminLogin}
                        className="bg-nh-blue text-white px-4 py-2 rounded font-bold"
                    >
                        확인
                    </button>
                </div>
            )}

            {/* Admin View: Status List & Controls */}
            {isAdmin ? (
                <div className="space-y-4">
                    <div className="bg-red-50 border border-red-200 p-4 rounded-lg flex justify-between items-center">
                        <span className="font-bold text-red-700">관리자 기능</span>
                        <button
                            onClick={handleReset}
                            className="flex items-center gap-2 bg-red-600 text-white px-3 py-1.5 rounded hover:bg-red-700 text-sm"
                        >
                            <RefreshCw size={16} />
                            데이터 초기화
                        </button>
                    </div>

                    {/* 현재 외출/외박 인원수 (복귀 전 인원 기준) */}
                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { type: '외출', color: 'bg-blue-50 border-blue-200 text-blue-700' },
                            { type: '외박', color: 'bg-purple-50 border-purple-200 text-purple-700' }
                        ].map(({ type, color }) => (
                            <div key={type} className={`border rounded-lg p-3 text-center ${color}`}>
                                <span className="block text-sm font-medium">{type} 중</span>
                                <span className="block text-2xl font-bold">
                                    {loading ? '-' : outings.filter((item) => item.type === type).length}명
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="space-y-3">
                        <h3 className="font-bold text-lg text-gray-800 px-1">현황 리스트</h3>
                        {loading ? (
                            <p className="text-center text-gray-500 py-4">로딩 중...</p>
                        ) : outings.length === 0 ? (
                            <div className="text-center py-8 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                                <p className="text-gray-400">신청 내역이 없습니다.</p>
                            </div>
                        ) : (
                            outings.map((item) => (
                                <div key={item.id} className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex justify-between items-center">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className={`text-xs px-1.5 py-0.5 rounded ${item.type === '외박' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                                                {item.type}
                                            </span>
                                            <span className="font-bold text-gray-800">{item.name}</span>
                                            <span className="text-sm text-gray-500">({item.student_id})</span>
                                        </div>
                                        <div className="text-xs text-gray-500">
                                            <span className="mr-2">📍 {item.destination}</span>
                                            <span>🕒 {format(new Date(item.created_at), 'yyyy-MM-dd HH:mm')} 출발</span>
                                        </div>
                                    </div>

                                    {item.status === 'active' ? (
                                        <button
                                            onClick={() => handleAdminReturn(item.id)}
                                            className="text-nh-blue font-bold text-sm border border-nh-blue px-2 py-1 rounded hover:bg-blue-50"
                                        >
                                            외출중 (복귀처리)
                                        </button>
                                    ) : (
                                        <div className="flex flex-col items-end">
                                            <span className="flex items-center gap-1 text-green-600 text-sm font-medium">
                                                <CheckCircle size={14} /> 복귀완료
                                            </span>
                                            <span className="text-xs text-gray-400">
                                                {item.returned_at ? format(new Date(item.returned_at), 'yyyy-MM-dd HH:mm') : ''}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            ) : (
                <>
                    {/* Student View */}
                    {showForm ? (
                        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                                <LogOut size={20} className="text-nh-blue" />
                                신청서 작성
                            </h3>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs text-gray-500 mb-1">교번</label>
                                        <input
                                            type="text"
                                            value={formData.studentId}
                                            onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                                            className="w-full p-2 border border-gray-200 rounded focus:border-nh-blue focus:ring-1 focus:ring-nh-blue outline-none transition-colors"
                                            placeholder="예: 12"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-gray-500 mb-1">성명</label>
                                        <input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="w-full p-2 border border-gray-200 rounded focus:border-nh-blue focus:ring-1 focus:ring-nh-blue outline-none transition-colors"
                                            placeholder="홍길동"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs text-gray-500 mb-1">구분</label>
                                    <div className="flex gap-2">
                                        {['외출', '외박'].map((type) => (
                                            <button
                                                key={type}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, type })}
                                                className={`flex-1 py-2 rounded border ${formData.type === type ? 'bg-nh-blue text-white border-nh-blue' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                                            >
                                                {type}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs text-gray-500 mb-1">목적지</label>
                                    <input
                                        type="text"
                                        value={formData.destination}
                                        onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                                        className="w-full p-2 border border-gray-200 rounded focus:border-nh-blue focus:ring-1 focus:ring-nh-blue outline-none transition-colors"
                                        placeholder="예: 구례읍"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className={`w-full text-white py-3 rounded-lg font-bold transition-colors shadow-sm active:scale-[0.98] ${isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-nh-green hover:bg-green-600'}`}
                                >
                                    {isSubmitting ? '처리 중...' : '출발하기 (신청)'}
                                </button>
                                {!isTimeAllowed() && (
                                    <p className="text-xs text-red-500 text-center mt-2">
                                        * 현재는 신청 가능 시간이 아닙니다 (18:00 ~ 22:55)
                                    </p>
                                )}

                                <div className="border-t border-gray-100 pt-4 space-y-2">
                                    <button
                                        type="button"
                                        onClick={handleFind}
                                        disabled={isFinding}
                                        className="w-full border border-nh-blue text-nh-blue bg-white py-3 rounded-lg font-bold hover:bg-blue-50 transition-colors active:scale-[0.98] disabled:opacity-50"
                                    >
                                        {isFinding ? '찾는 중...' : '이미 외출 중이신가요? 복귀하기'}
                                    </button>
                                    <p className="text-xs text-gray-500 text-center">
                                        교번과 성명만 입력하고 누르세요. (시간 제한 없음)
                                    </p>
                                </div>
                            </form>
                        </div>
                    ) : (
                        /* Active Status View (Return Mode) */
                        <div className="space-y-4">
                            <div className="bg-blue-50 border border-blue-200 p-6 rounded-xl text-center space-y-4">
                                <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-full shadow-sm mb-2">
                                    <span className="text-3xl">🏃</span>
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-gray-800 mb-1">
                                        {currentRequestData?.type} 중입니다
                                    </h3>
                                    <p className="text-gray-500 text-sm">
                                        안전하게 다녀오세요!
                                    </p>
                                </div>

                                <div className="bg-white p-4 rounded-lg text-left space-y-2 text-sm text-gray-600">
                                    <div className="flex justify-between">
                                        <span>신청자</span>
                                        <span className="font-bold text-gray-800">{currentRequestData?.name} ({currentRequestData?.student_id})</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>목적지</span>
                                        <span className="font-bold text-gray-800">{currentRequestData?.destination}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>출발시간</span>
                                        <span className="font-bold text-gray-800">
                                            {currentRequestData?.created_at && format(new Date(currentRequestData.created_at), 'yyyy-MM-dd HH:mm')}
                                        </span>
                                    </div>
                                </div>

                                <button
                                    onClick={handleReturn}
                                    className="w-full bg-nh-blue text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition-colors shadow-sm active:scale-[0.98] flex items-center justify-center gap-2"
                                >
                                    <CheckCircle size={20} />
                                    복귀하기
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default Outing;
