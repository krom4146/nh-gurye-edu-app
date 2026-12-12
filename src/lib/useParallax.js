import { useEffect } from 'react';

// 스크롤 위치(와 PC의 마우스 위치)에 맞춰 요소를 직접 움직입니다.
// draw(element, { y, max, mx, my }) : y 스크롤 위치, max 최대 스크롤, mx/my 마우스 위치(-1 ~ 1)
export const useParallax = (ref, draw) => {
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        const target = { mx: 0, my: 0 };
        const now = { mx: 0, my: 0 };
        let frame = 0;

        const render = () => {
            frame = 0;
            if (!ref.current) return;

            now.mx += (target.mx - now.mx) * 0.08;
            now.my += (target.my - now.my) * 0.08;

            const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            const y = Math.min(Math.max(0, window.scrollY), max);
            draw(ref.current, { y, max, mx: now.mx, my: now.my });

            // 마우스를 부드럽게 따라가는 동안에만 계속 그립니다.
            if (Math.abs(target.mx - now.mx) + Math.abs(target.my - now.my) > 0.004) schedule();
        };
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(render);
        };
        const onMouse = (e) => {
            target.mx = (e.clientX / window.innerWidth) * 2 - 1;
            target.my = (e.clientY / window.innerHeight) * 2 - 1;
            schedule();
        };

        schedule();
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
        if (hasMouse) window.addEventListener('pointermove', onMouse, { passive: true });

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', schedule);
            window.removeEventListener('pointermove', onMouse);
        };
    }, [ref, draw]);
};
