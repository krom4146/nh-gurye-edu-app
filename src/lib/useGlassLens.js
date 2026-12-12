import { useEffect, useState } from 'react';

// 유리 가장자리에서 배경이 휘어 보이게 하는 굴절 지도(빨강 = 가로, 초록 = 세로 이동량)를 만듭니다.
// 배경에 굴절을 적용하는 기능은 크롬 계열(안드로이드, 삼성 인터넷, PC)만 지원합니다.
// 아이폰과 사양이 낮은 기기에서는 굴절 없이 흐림과 테두리 빛만 표시됩니다.
const canRefract = () =>
    /Chrome\//.test(navigator.userAgent) &&
    (navigator.deviceMemory ?? 8) >= 4 &&
    !window.matchMedia('(prefers-reduced-transparency: reduce)').matches;

const RADIUS = 26;
const BEVEL = 24;
const maps = new Map();

const createMap = (width, height) => {
    const key = `${width}x${height}`;
    if (maps.has(key)) return maps.get(key);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    const image = context.createImageData(width, height);

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            // 둥근 사각형의 가장자리까지 거리와 바깥쪽 방향
            const px = x + 0.5 - width / 2;
            const py = y + 0.5 - height / 2;
            const qx = Math.abs(px) - (width / 2 - RADIUS);
            const qy = Math.abs(py) - (height / 2 - RADIUS);
            const inCorner = qx > 0 && qy > 0;
            const length = Math.hypot(qx, qy) || 1;
            const depth = RADIUS - (inCorner ? length : Math.max(qx, qy));
            const nx = inCorner ? (qx / length) * Math.sign(px) : qx > qy ? Math.sign(px) : 0;
            const ny = inCorner ? (qy / length) * Math.sign(py) : qx > qy ? 0 : Math.sign(py);
            const bend = Math.min(1, Math.max(0, 1 - depth / BEVEL)) ** 2;

            const i = (y * width + x) * 4;
            image.data[i] = 127.5 - nx * bend * 127;
            image.data[i + 1] = 127.5 - ny * bend * 127;
            image.data[i + 2] = 128;
            image.data[i + 3] = 255;
        }
    }

    context.putImageData(image, 0, 0);
    maps.set(key, canvas.toDataURL());
    return maps.get(key);
};

// 카드 크기에 맞는 굴절 지도를 돌려줍니다. 지원하지 않는 기기에서는 null입니다.
export const useGlassLens = (ref) => {
    const [lens, setLens] = useState(null);

    useEffect(() => {
        if (!canRefract()) return;

        const observer = new ResizeObserver(() => {
            const width = ref.current?.offsetWidth;
            const height = ref.current?.offsetHeight;
            if (width && height) setLens({ width, height, map: createMap(width, height) });
        });
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [ref]);

    return lens;
};
