import React, { useRef } from 'react';
import { useParallax } from '../lib/useParallax';

// 배경은 내용보다 느리게 움직이고, 맨 아래까지 내리면 교육원 전경이 제자리에 옵니다.
const drawSky = (el, { y, max, mx, my }) => {
    el.style.transform = `translate3d(${mx * -8}px, ${(y - max) * 0.35 + my * -5}px, 0) scale(1.05)`;
};

// 볼 때마다 별자리가 바뀌지 않도록 정해진 순서의 난수를 씁니다.
const createRandom = (seed) => () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
};
const random = createRandom(20261212);

// 움직이지 않는 잔별: 요소 하나의 그림자로 한꺼번에 그립니다.
const smallStars = Array.from({ length: 150 }, () => {
    const x = Math.round(random() * 460);
    const y = Math.round(random() ** 1.3 * 420);
    return `${x}px ${y}px 0 ${random() < 0.2 ? 0.3 : 0}px rgb(225 235 255 / ${(0.3 + random() * 0.5).toFixed(2)})`;
}).join(',');

// 반짝이는 별: 유리 카드 뒤에서는 휴대폰에 부담이 되므로 소개 문구가 있는 위쪽 하늘에만 둡니다.
const twinklingStars = Array.from({ length: 96 }, (_, index) => {
    const left = random() * 100;
    const top = 20 + random() * 340;
    // 글자 뒤의 별은 쉼표나 점으로 보이지 않도록 작고 흐리게 합니다.
    const behindText = left > 8 && left < 92 && top > 110 && top < 315;
    const size = behindText ? 1.2 : index % 6 === 0 ? 3.5 : 1.5 + random() * 1.2;
    return {
        left: `${left.toFixed(1)}%`,
        top: `${Math.round(top)}px`,
        width: `${size.toFixed(1)}px`,
        height: `${size.toFixed(1)}px`,
        animationDuration: `${(1.8 + random() * 3.2).toFixed(2)}s`,
        animationDelay: `${(random() * -5).toFixed(2)}s`,
        ...(behindText && { background: 'rgb(225 235 255 / 0.55)', boxShadow: 'none' }),
    };
});

const HomeSky = ({ night }) => {
    const ref = useRef(null);
    useParallax(ref, drawSky);

    return (
        <div ref={ref} className="home-sky" aria-hidden="true">
            {night && (
                <div className="home-stars">
                    <span className="home-small-stars" style={{ boxShadow: smallStars }} />
                    {twinklingStars.map((style, index) => (
                        <span key={index} className="home-star" style={style} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default HomeSky;
