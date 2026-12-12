import { useSyncExternalStore } from 'react';

// 18시부터 다음날 6시 전까지를 밤으로 봅니다. (휴대폰 시계 기준)
export const isNight = (date = new Date()) => {
    const hour = date.getHours();
    return hour >= 18 || hour < 6;
};

// 앱을 켜둔 채 시간이 지나거나 다시 열었을 때에도 낮과 밤이 바뀌도록 확인합니다.
const subscribe = (onChange) => {
    const timer = setInterval(onChange, 30_000);
    document.addEventListener('visibilitychange', onChange);
    return () => {
        clearInterval(timer);
        document.removeEventListener('visibilitychange', onChange);
    };
};

export const useIsNight = () => useSyncExternalStore(subscribe, () => isNight());
