import React, { useEffect, useRef, useState } from 'react';
import { BedDouble, BookOpen, Coffee, Dumbbell, MoveHorizontal, Presentation, School, Trees, Utensils, X } from 'lucide-react';

// 전경 사진(1420 x 650)에서 x, y는 시설 위치, labelY는 이름표 높이입니다. 이름표끼리 겹치지 않게 높이를 다르게 둡니다.
const MAP = { src: '/facility_map.webp', width: 1420, height: 650 };

const facilities = [
    {
        id: '1', name: '연수동', icon: School, category: '교육시설', location: '본관',
        desc: '교육원의 핵심 학습 공간',
        details: [
            '1층 (원장실, 교육팀, 소강당, 강사대기실)',
            '2층 (강의실: 201호,202호, 분임토의실: 203호~206호, 교수연구실, 대강당, 행사홀)',
            '3층 (강의실: 301호~303호, 분임토의실: 304호~308호)'
        ],
        image: '/training.jpg',
        x: 1075, y: 262, labelY: 165
    },
    {
        id: '2', name: '식당', icon: Utensils, category: '편의시설', location: '본관',
        desc: '전국 최고 밥맛!',
        details: ['조식 07:40~08:20', '중식 13:00~13:40', '석식 18:00~18:40'],
        image: '/cafeteria.jpg',
        x: 862, y: 305, labelY: 185
    },
    {
        id: '3', name: '숙소동', icon: BedDouble, category: '숙박시설', location: '숙소동',
        desc: '편안한 휴식 공간',
        details: ['숙소: 1~3층', '화장실/세탁실: 1층(여자), 2층/3층(남자)'],
        image: '/dormitory.jpg',
        x: 270, y: 280, labelY: 185
    },
    {
        id: '4', name: '독서실', icon: BookOpen, category: '학습시설', location: '복지동',
        desc: '최고의 시설을 자랑하는 집중의 공간',
        details: ['24시간 운영'],
        image: '/library.jpg',
        x: 535, y: 240, labelY: 125
    },
    {
        id: '5', name: '체력단련실', icon: Dumbbell, category: '체육시설', location: '복지동',
        desc: '일과 후 체력 증진!',
        details: ['런닝머신, 천국의 계단, 실내 자전거, 웨이트 기구, 탁구장 완비', '운영시간: ~22시까지'],
        image: '/gym.jpg',
        x: 655, y: 205, labelY: 50
    },
    {
        id: '6', name: '카페혜움', icon: Coffee, category: '편의시설', location: '복지동',
        desc: '커피 한 잔의 여유',
        details: ['카페 및 미니편의점 운영(08:00~22:00, 신규과정 19시까지)'],
        image: '/cafe.jpg',
        x: 735, y: 232, labelY: 120
    },
    {
        id: '7', name: '대강당', icon: Presentation, category: '교육시설', location: '본관',
        desc: '주요행사',
        details: ['252석의 규모로 입수료식 및 조합원교육이 이루어지는 곳'],
        image: '/grand auditorium.jpg',
        x: 1275, y: 305, labelY: 205
    },
    {
        id: '8', name: '산책로', icon: Trees, category: '휴식시설', location: '야외',
        desc: '교육원 명소',
        details: ['저녁 조명이 특히 아름다운 힐링 산책로'],
        image: '/trail.webp',
        x: 700, y: 555, labelY: 460
    }
];

const percent = (value, total) => `${(value / total) * 100}%`;

const FacilityMap = ({ scrollRef, selectedId, onSelect }) => (
    <section className="relative -mx-4 -mt-4" aria-label="교육원 전경 지도">
        <div ref={scrollRef} className="overflow-x-auto overscroll-x-contain">
            <div className="relative h-[23rem]" style={{ aspectRatio: `${MAP.width} / ${MAP.height}` }}>
                <img src={MAP.src} alt="교육원 전경" width={MAP.width} height={MAP.height} className="w-full h-full max-w-none" draggable={false} />

                {facilities.map((item) => {
                    const Icon = item.icon;
                    const selected = selectedId === item.id;
                    return (
                        <React.Fragment key={item.id}>
                            {/* 이름표와 실제 위치를 잇는 선 */}
                            <span
                                aria-hidden="true"
                                className="absolute w-0.5 -translate-x-1/2 bg-white pointer-events-none shadow-[0_0_3px_rgb(0_0_0/0.5)]"
                                style={{ left: percent(item.x, MAP.width), top: percent(item.labelY, MAP.height), height: percent(item.y - item.labelY, MAP.height) }}
                            >
                                <span className="absolute bottom-0 left-1/2 w-3 h-3 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white bg-nh-blue" />
                            </span>
                            <button
                                type="button"
                                onClick={() => onSelect(item)}
                                className="absolute z-10 -translate-x-1/2 -translate-y-1/2 py-1.5 active:scale-95 transition-transform"
                                style={{ left: percent(item.x, MAP.width), top: percent(item.labelY, MAP.height) }}
                            >
                                <span className={`flex items-center gap-1 h-8 pl-2 pr-2.5 rounded-full text-[0.9375rem] font-bold whitespace-nowrap shadow-[0_2px_8px_rgb(0_0_0/0.35)] ${selected ? 'bg-nh-blue text-white' : 'bg-white text-gray-900'}`}>
                                    <Icon size={17} strokeWidth={2} className={selected ? '' : 'text-nh-blue'} />
                                    {item.name}
                                </span>
                            </button>
                        </React.Fragment>
                    );
                })}
            </div>
        </div>
        <p className="absolute left-3 bottom-3 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-900/70 text-white text-sm pointer-events-none">
            <MoveHorizontal size={16} /> 사진을 좌우로 밀어 보세요
        </p>
    </section>
);

const FacilitySheet = ({ facility, onClose }) => {
    const closeRef = useRef(null);

    useEffect(() => {
        const onKeyDown = (e) => e.key === 'Escape' && onClose();
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', onKeyDown);
        closeRef.current?.focus({ preventScroll: true });
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-[60] flex items-end justify-center">
            <div className="sheet-backdrop absolute inset-0 bg-gray-900/50" onClick={onClose} />
            <div role="dialog" aria-modal="true" aria-label={facility.name} className="sheet-panel relative w-full max-w-md max-h-[88dvh] overflow-y-auto overscroll-contain bg-white rounded-t-3xl">
                <div className="relative">
                    <img src={facility.image} alt={facility.name} className="w-full aspect-[4/3] object-cover bg-gray-200" />
                    <button
                        ref={closeRef}
                        type="button"
                        onClick={onClose}
                        aria-label="닫기"
                        className="absolute top-3 right-3 grid place-items-center w-11 h-11 rounded-full bg-gray-900/60 text-white"
                    >
                        <X size={22} />
                    </button>
                </div>
                <div className="p-5 pb-[calc(2rem+env(safe-area-inset-bottom))]">
                    <span className="inline-block px-2.5 py-1 bg-blue-50 text-nh-blue text-sm font-semibold rounded-md">
                        {facility.category} · {facility.location}
                    </span>
                    <h3 className="mt-2 text-2xl font-bold text-gray-900">{facility.name}</h3>
                    <p className="mt-1 text-[1.0625rem] text-gray-700">{facility.desc}</p>
                    <ul className="mt-4 space-y-2.5">
                        {facility.details.map((detail) => (
                            <li key={detail} className="flex gap-2.5 text-[1.0625rem] leading-relaxed text-gray-800">
                                <span className="shrink-0 w-1.5 h-1.5 mt-[0.65em] rounded-full bg-nh-blue" aria-hidden="true" />
                                {detail}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
};

const Facility = () => {
    const [selected, setSelected] = useState(null);
    const mapRef = useRef(null);
    const close = React.useCallback(() => setSelected(null), []);

    // 이름표가 많이 모인 가운데부터 보여줍니다.
    useEffect(() => {
        const map = mapRef.current;
        map.scrollLeft = (map.scrollWidth * 635) / MAP.width - map.clientWidth / 2;
    }, []);

    return (
        <div>
            <FacilityMap scrollRef={mapRef} selectedId={selected?.id} onSelect={setSelected} />

            <h2 className="page-title mt-6 mb-3">시설 안내</h2>
            <div className="grid grid-cols-2 gap-3">
                {facilities.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelected(item)}
                        className="card flex flex-col overflow-hidden text-left active:scale-[0.98] transition-transform"
                    >
                        <img src={item.image} alt="" loading="lazy" className="w-full aspect-[4/3] object-cover bg-gray-200" />
                        <span className="block px-3.5 pt-3 pb-3.5">
                            <span className="block text-lg leading-snug font-bold text-gray-900">{item.name}</span>
                            <span className="block mt-0.5 text-[0.9375rem] leading-snug text-gray-600">{item.desc}</span>
                        </span>
                    </button>
                ))}
            </div>

            {selected && <FacilitySheet facility={selected} onClose={close} />}
        </div>
    );
};

export default Facility;
