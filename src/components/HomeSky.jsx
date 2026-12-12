import React, { useRef } from 'react';
import { useParallax } from '../lib/useParallax';

// 배경은 내용보다 느리게 움직이고, 맨 아래까지 내리면 교육원 전경이 제자리에 옵니다.
const drawSky = (el, { y, max, mx, my }) => {
    el.style.transform = `translate3d(${mx * -8}px, ${(y - max) * 0.35 + my * -5}px, 0) scale(1.05)`;
};

const HomeSky = () => {
    const ref = useRef(null);
    useParallax(ref, drawSky);

    return <div ref={ref} className="home-sky" aria-hidden="true" />;
};

export default HomeSky;
