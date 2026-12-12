import React, { useState } from 'react';
import { Clock, Phone, VolumeX, Cigarette, UserCheck, Utensils, AlertTriangle, BookOpen, FileWarning, ChevronDown, ChevronUp, Search, X } from 'lucide-react';

const rules = [
    { icon: UserCheck, title: '인사', desc: '다들 서로가 처음이시죠. 우리 먼저 인사 나눠요. (명찰 착용 권장)' },
    { icon: Utensils, title: '식사', desc: '농협구례교육원은 밥맛이 전국 최고! 3끼 식사 꼭 하세요.' },
    { icon: Phone, title: '불편사항 접수', desc: <>일과시간 중: 지도교수/반장, 이후: 당직자 <span className="whitespace-nowrap">(061-780-1000)</span></> },
    { icon: VolumeX, title: '휴식/정숙', desc: '23시 이후에는 본인의 숙소에서만 머물러 주세요.' },
    { icon: Cigarette, title: '흡연', desc: '비흡연자를 위해 담배는 야외(지정장소)에서만!', isSmoking: true },
    { icon: Clock, title: '강의실 이동', desc: '수업시작 10분전에는 강의실로 이동해 주세요.' },
];

const penalties = [
    { reason: '가. 교육원 내에서 무단으로 음주한 자', point: -6 },
    { reason: '나. 무단 결강자(시간당)', point: -2 },
    { reason: '다. 외출·외박 시 복귀 시간을 지키지 않은 자', point: -2 },
    { reason: '라. 고성방가 등 생활 질서를 해친 자', point: -2 },
    { reason: '마. 강의 이외의 교육활동 무단 불참자', point: -2 },
    { reason: '바. 휴대전화 사용 등 학습태도 불량', point: -2 },
    { reason: '사. 금연구역에서의 흡연자', point: -2 },
    { reason: '아. 무단 지각자', point: -1 },
    { reason: '자. 복장불량자(명찰 미패용, 슬리퍼 등)', point: -1 },
    { reason: '차. 출석등록 미실시자(사전서명 및 대리서명 포함)', point: -1 },
    { reason: '카. 기타 지시사항 불이행자', point: -2 },
];

const LifeGuide = () => {
    const [isRulesOpen, setIsRulesOpen] = useState(false);
    const [isSmokingModalOpen, setIsSmokingModalOpen] = useState(false);

    return (
        <div className="space-y-8 pb-8">
            {/* Meal Time */}
            <section>
                <h2 className="page-title mb-4">
                    식사 시간표
                </h2>
                <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="card px-1 py-4">
                        <span className="block text-sm text-gray-500">아침</span>
                        <span className="block mt-1 text-[1.375rem] leading-tight font-bold text-nh-blue">07:40</span>
                        <span className="block mt-0.5 text-sm text-gray-600">~ 08:20</span>
                    </div>
                    <div className="card px-1 py-4">
                        <span className="block text-sm text-gray-500">점심</span>
                        <span className="block mt-1 text-[1.375rem] leading-tight font-bold text-nh-blue">13:00</span>
                        <span className="block mt-0.5 text-sm text-gray-600">~ 13:40</span>
                    </div>
                    <div className="card px-1 py-4">
                        <span className="block text-sm text-gray-500">저녁</span>
                        <span className="block mt-1 text-[1.375rem] leading-tight font-bold text-nh-blue">18:00</span>
                        <span className="block mt-0.5 text-sm text-gray-600">~ 18:40</span>
                    </div>
                </div>
            </section>

            {/* Rules Grid */}
            <section>
                <h2 className="page-title mb-4">
                    생활 가이드
                </h2>
                <div className="grid grid-cols-2 gap-3">
                    {rules.map((rule, index) => (
                        <div
                            key={index}
                            onClick={rule.isSmoking ? () => setIsSmokingModalOpen(true) : undefined}
                            className={`card p-4 flex flex-col items-start ${
                                rule.isSmoking
                                    ? 'cursor-pointer active:scale-[0.98] transition-transform'
                                    : ''
                            }`}
                        >
                            <div className="mb-2.5 text-nh-blue">
                                <rule.icon size={26} strokeWidth={1.75} />
                            </div>
                            <h3 className="font-bold text-gray-900 mb-1">{rule.title}</h3>
                            <p className="text-sm leading-relaxed text-gray-600 break-keep">{rule.desc}</p>
                            {rule.isSmoking && (
                                <span className="mt-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-nh-blue">
                                    <Search size={13} /> 지정장소 사진 보기
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            </section>

            {/* Smoking Area Modal */}
            {isSmokingModalOpen && (
                <div
                    className="fixed inset-0 m-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
                    onClick={() => setIsSmokingModalOpen(false)}
                >
                    <div
                        className="bg-white w-full max-w-sm rounded-2xl shadow-xl p-5 space-y-4 animate-in zoom-in-95 fade-in duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold text-gray-900">
                                실외 지정 흡연장소 안내
                            </h3>
                            <button
                                onClick={() => setIsSmokingModalOpen(false)}
                                className="grid place-items-center w-11 h-11 -mr-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
                                aria-label="닫기"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Image */}
                        <div className="overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                            <img
                                src="/smoking_area.jpg"
                                alt="실외 지정 흡연장소"
                                className="w-full rounded-xl object-cover"
                            />
                        </div>

                        {/* Modal Footer Button */}
                        <button
                            onClick={() => setIsSmokingModalOpen(false)}
                            className="btn-primary"
                        >
                            확인 / 닫기
                        </button>
                    </div>
                </div>
            )}

            {/* Accordion for Rules */}
            <section className="pt-4">
                <button
                    onClick={() => setIsRulesOpen(!isRulesOpen)}
                    className="card w-full p-4 min-h-14 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                    <span className="font-bold text-gray-800 flex items-center gap-2">
                        <BookOpen size={20} strokeWidth={1.75} className="text-nh-blue" /> 교육원 생활수칙 보기
                    </span>
                    {isRulesOpen ? <ChevronUp className="text-gray-500" /> : <ChevronDown className="text-gray-500" />}
                </button>

                {isRulesOpen && (
                    <div className="mt-4 space-y-6 animate-in slide-in-from-top-4 fade-in duration-300">
                        {/* Warning Banner */}
                        <div className="bg-red-50 border border-red-200 p-5 rounded-2xl text-center">
                            <AlertTriangle className="mx-auto text-red-600 mb-2" size={40} />
                            <h2 className="text-xl font-bold text-red-700 mb-1">제18조 퇴교사유(일부 발췌)</h2>
                            <div className="text-red-600 font-medium text-sm text-left inline-block mt-2 space-y-1">
                                <p>1. 교육생활 평가 감점 합산 점수 10점 초과</p>
                                <p>2. 정당한 사유 없이 수강을 거부</p>
                                <p>3. 지도교수 또는 지도교수의 지시를 받은 직원의 시정지도 거부</p>
                                <p>4. 정규 교육시간 중 무단으로 외출·외박</p>
                                <p>5. 도박·절도·폭력·괴롭힘·성희롱 행위 등 품위를 훼손한 자</p>
                                <p>6. 평가 감점 사항 중 동일한 감점 항목 3회 지적</p>
                            </div>
                        </div>

                        {/* Penalty List */}
                        <div className="card overflow-hidden">
                            <div className="p-4 bg-gray-50 border-b border-gray-100 flex items-center gap-2">
                                <FileWarning className="text-gray-600" />
                                <h3 className="font-bold text-gray-800">벌점기준표(1회 기준, 일부 발췌)</h3>
                            </div>
                            <div className="overflow-x-auto">
                                <div className="divide-y divide-gray-100">
                                    {penalties.map((item, index) => (
                                        <div key={index} className="p-4 flex justify-between items-center gap-4 hover:bg-gray-50 transition-colors">
                                            <span className="text-gray-700 font-medium">{item.reason}</span>
                                            <span className="shrink-0 text-red-600 font-bold bg-red-50 px-2 py-1 rounded-md text-sm">
                                                {item.point}점
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
};

export default LifeGuide;

