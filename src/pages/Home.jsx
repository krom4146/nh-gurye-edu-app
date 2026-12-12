import React, { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Map, AlertCircle, CheckSquare, ChevronRight, Coffee, Plane, ClipboardList } from 'lucide-react';
import { useGlassLens } from '../lib/useGlassLens';
import { useParallax } from '../lib/useParallax';

const GAME_URL = 'https://nh-nongsim-guardian-bn30ntbj4-krom4146-3126s-projects.vercel.app/campaign/';

const menuItems = [
    { icon: LogOut, label: '외출/외박 신청', to: '/outing', move: 'group-hover:translate-x-1 group-active:translate-x-1' },
    { icon: Map, label: '시설 안내', to: '/facility', move: 'group-hover:-rotate-8 group-active:-rotate-8' },
    { icon: Coffee, label: '생활 안내', to: '/life', move: 'group-hover:-translate-y-1 group-active:-translate-y-1' },
    { icon: AlertCircle, label: '건의사항', to: '/suggestions', move: 'group-hover:scale-115 group-active:scale-115' },
    { icon: CheckSquare, label: '퇴실시 주의사항', to: '/bedding', move: 'group-hover:scale-115 group-active:scale-115' },
    { icon: ClipboardList, label: '수료의견 작성', to: '/survey', move: 'group-hover:rotate-8 group-active:rotate-8' },
];

// 앱을 열고 처음 볼 때만 순서대로 나타나고, 다른 화면에 갔다 돌아오면 바로 보입니다.
let hasPlayedIntro = false;

// 손가락이나 마우스가 닿은 위치로 빛을 옮깁니다.
const moveLight = (e) => {
    const el = e.currentTarget;
    const box = el.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const y = (e.clientY - box.top) / box.height;
    el.style.setProperty('--light-x', `${x * 100}%`);
    el.style.setProperty('--light-y', `${y * 100}%`);
    return { el, x, y };
};

// PC에서 마우스를 올리면 카드가 살짝 떠오르며 마우스 쪽으로 기울어집니다.
const tilt = (e) => {
    if (e.pointerType !== 'mouse') return;
    const { el, x, y } = moveLight(e);
    el.style.transform = `perspective(700px) translateY(-4px) rotateX(${(0.5 - y) * 8}deg) rotateY(${(x - 0.5) * 8}deg)`;
};

const resetTilt = (e) => {
    e.currentTarget.style.transform = '';
};

const GlassButton = ({ className, rise, children, ...props }) => {
    const ref = useRef(null);
    const lensId = useId();
    const lens = useGlassLens(ref);

    return (
        <button
            ref={ref}
            type="button"
            onPointerDown={moveLight}
            onPointerMove={tilt}
            onPointerLeave={resetTilt}
            className={`glass group w-full text-left text-gray-900 ${className} ${rise.className ?? ''}`}
            style={{ ...rise.style, ...(lens && { '--glass-lens': `url("#${lensId}") blur(3px)` }) }}
            {...props}
        >
            {lens && (
                <svg className="glass-lens" width="0" height="0" aria-hidden="true">
                    <filter id={lensId} x="0" y="0" width={lens.width} height={lens.height} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
                        <feImage href={lens.map} x="0" y="0" width={lens.width} height={lens.height} preserveAspectRatio="none" result="map" />
                        <feDisplacementMap in="SourceGraphic" in2="map" scale="64" xChannelSelector="R" yChannelSelector="G" />
                    </filter>
                </svg>
            )}
            {children}
        </button>
    );
};

// 소개 문구는 메뉴보다 천천히 올라가면서 흐려집니다.
const drawIntro = (el, { y }) => {
    el.style.transform = `translate3d(0, ${y * 0.4}px, 0)`;
    el.style.opacity = Math.max(0, 1 - y / 120);
};

const Home = () => {
    const navigate = useNavigate();
    const introRef = useRef(null);
    const [playIntro] = useState(() => !hasPlayedIntro);
    useParallax(introRef, drawIntro);

    useEffect(() => {
        hasPlayedIntro = true;
    }, []);

    const rise = (order) => (playIntro ? { className: 'rise', style: { animationDelay: `${order * 50}ms` } } : {});

    return (
        <>
            {/* 소개 문구: 메뉴와 구분되도록 하늘 위에 따로 배치 */}
            <section ref={introRef} className="pt-5 pb-11 text-center text-gray-900">
                <div {...rise(0)}>
                    <h2 className="text-[1.875rem] leading-tight font-bold tracking-tight">구례교육원에 스며듦</h2>
                    <span className="block w-9 h-[3px] mx-auto mt-4 mb-4 rounded-full bg-nh-yellow" aria-hidden="true" />
                    <p className="text-[clamp(0.75rem,3.55vw,0.9375rem)] leading-[1.8] tracking-[-0.03em]">
                        짧게는 이틀, 길게는 2주일 머무는 교육생도<br />
                        1년 365일 중 대부분의 시간을 이곳에서 보내는 직원들도<br />
                        편안함, 성장, 동료애를 느끼는 농협구례교육원이 되길 바라며...
                    </p>
                </div>
            </section>

            {/* 메뉴 */}
            <section className="home-sheet relative -mx-4 px-4 pt-5 pb-28 space-y-3">
                <GlassButton
                    rise={rise(2)}
                    onClick={() => window.location.href = GAME_URL}
                    className="flex items-center gap-4 p-4"
                >
                    <span className="grid place-items-center w-12 h-12 shrink-0 rounded-2xl bg-nh-yellow text-[#3a2700]">
                        <Plane size={26} strokeWidth={1.75} className="transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:-translate-y-1 group-active:translate-x-1 group-active:-translate-y-1" />
                    </span>
                    <span className="flex-1">
                        <span className="block text-[1.0625rem] font-bold">농심천심 GUARDIAN</span>
                        <span className="block mt-1 text-[0.8125rem] leading-snug">전국 8개권역을 잇는 비행작전으로 전국의 쌀브랜드를 모으세요.</span>
                    </span>
                    <ChevronRight size={20} className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
                </GlassButton>

                <div className="grid grid-cols-2 gap-3">
                    {menuItems.map((item, index) => {
                        const Icon = item.icon;
                        return (
                            <GlassButton
                                key={item.to}
                                rise={rise(index + 3)}
                                onClick={() => navigate(item.to)}
                                className="flex flex-col justify-between h-[6.25rem] p-4"
                            >
                                <Icon size={28} strokeWidth={1.75} className={`glass-icon transition-transform duration-200 ease-out ${item.move}`} />
                                <span className="font-semibold">{item.label}</span>
                            </GlassButton>
                        );
                    })}
                </div>
            </section>
        </>
    );
};

export default Home;
