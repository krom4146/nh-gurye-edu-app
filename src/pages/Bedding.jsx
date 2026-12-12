import React, { useState } from 'react';
import { Backpack, Check, Recycle } from 'lucide-react';

// labels의 x, y는 사진 안에서 이름표가 놓이는 위치(%)입니다. exclude는 배출하지 않는 것입니다.
const beddingItems = [
    {
        id: 1, title: '이불', note: '전체 배출', image: '/bedding_1.webp',
        labels: [{ text: '이불', x: 77.7, y: 40 }]
    },
    {
        id: 2, title: '침대 패드', note: '매트리스 커버 제외', exclude: true, image: '/bedding_2.webp',
        labels: [{ text: '침대 패드', x: 55.9, y: 39.3 }, { text: '매트리스 커버 제외', x: 39.7, y: 65.6, exclude: true }]
    },
    {
        id: 3, title: '베개피', note: '베개솜 제외', exclude: true, image: '/bedding_3.webp',
        labels: [{ text: '베개피', x: 78.7, y: 38.3 }, { text: '베개솜 제외', x: 55.2, y: 64.5, exclude: true }]
    },
];

const otherItems = [
    { id: 4, title: '개인 소지품 확인', note: '충전기, 옷 등', icon: Backpack },
    { id: 5, title: '쓰레기 분리수거', icon: Recycle },
];

const total = beddingItems.length + otherItems.length;

const CheckMark = ({ checked }) => (
    <span className={`grid place-items-center shrink-0 w-8 h-8 rounded-full border-2 transition-colors ${checked ? 'bg-[#2b8a1d] border-[#2b8a1d] text-white' : 'bg-white border-gray-300 text-transparent'}`}>
        <Check size={20} strokeWidth={3} />
    </span>
);

const Bedding = () => {
    const [checked, setChecked] = useState({});
    const count = Object.values(checked).filter(Boolean).length;

    const toggleCheck = (id) => {
        setChecked(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const checkProps = (id) => ({
        type: 'button',
        role: 'checkbox',
        'aria-checked': !!checked[id],
        onClick: () => toggleCheck(id),
    });
    const ring = (id) => (checked[id] ? 'ring-2 ring-[#2b8a1d]' : '');

    return (
        <div>
            <div className="flex items-end justify-between gap-3">
                <h2 className="page-title">퇴실 시 주의사항</h2>
                <span className="shrink-0 text-[0.9375rem] text-gray-600">
                    <b className="text-lg text-nh-blue">{count}</b> / {total} 확인
                </span>
            </div>
            <div className="h-1.5 mt-3 rounded-full bg-gray-200 overflow-hidden" aria-hidden="true">
                <div className="h-full rounded-full bg-nh-blue origin-left transition-transform duration-300" style={{ transform: `scaleX(${count / total})` }} />
            </div>

            <h3 className="mt-6 mb-3 text-lg font-bold text-gray-900">침구류 배출</h3>
            <div className="space-y-4">
                {beddingItems.map((item) => (
                    <button key={item.id} {...checkProps(item.id)} className={`card block w-full overflow-hidden text-left ${ring(item.id)}`}>
                        <span className="relative block">
                            <img src={item.image} alt="" className="w-full aspect-[2/1] object-fill bg-gray-200" />
                            {item.labels.map((label) => (
                                <span
                                    key={label.text}
                                    className={`absolute -translate-x-1/2 -translate-y-1/2 grid place-items-center min-w-[20%] h-[17%] min-h-8 px-2.5 rounded-lg text-[0.9375rem] font-bold whitespace-nowrap shadow-[0_2px_8px_rgb(0_0_0/0.25)] ${label.exclude ? 'bg-red-600 text-white' : 'bg-white text-gray-900'}`}
                                    style={{ left: `${label.x}%`, top: `${label.y}%` }}
                                >
                                    {label.text}
                                </span>
                            ))}
                        </span>
                        <span className="flex items-center gap-3 p-4">
                            <span className="flex-1">
                                <span className="block text-xl font-bold text-gray-900">{item.id}. {item.title}</span>
                                <span className={`block mt-0.5 text-[1.0625rem] font-semibold ${item.exclude ? 'text-red-600' : 'text-gray-600'}`}>{item.note}</span>
                            </span>
                            <CheckMark checked={checked[item.id]} />
                        </span>
                    </button>
                ))}
            </div>

            <h3 className="mt-7 mb-3 text-lg font-bold text-gray-900">나가기 전 확인</h3>
            <div className="space-y-3">
                {otherItems.map((item) => {
                    const Icon = item.icon;
                    return (
                        <button key={item.id} {...checkProps(item.id)} className={`card flex items-center gap-3.5 w-full p-4 text-left ${ring(item.id)}`}>
                            <span className="grid place-items-center shrink-0 w-12 h-12 rounded-xl bg-blue-50 text-nh-blue">
                                <Icon size={26} strokeWidth={1.75} />
                            </span>
                            <span className="flex-1">
                                <span className="block text-lg leading-snug font-bold text-gray-900">{item.title}</span>
                                {item.note && <span className="block text-base text-gray-600">{item.note}</span>}
                            </span>
                            <CheckMark checked={checked[item.id]} />
                        </button>
                    );
                })}
            </div>

            <p className={`mt-6 text-center text-base ${count === total ? 'font-semibold text-[#237318]' : 'text-gray-600'}`} role="status">
                {count === total ? '모든 항목을 확인했습니다.' : '모든 항목을 확인 후 퇴실해주세요.'}
            </p>
        </div>
    );
};

export default Bedding;
