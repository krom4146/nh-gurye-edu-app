import { supabase } from './supabaseClient';

// DB 함수(RPC) 호출 전용. 화면에서는 테이블을 직접 읽거나 쓰지 않습니다.
// 비밀번호 확인은 모두 DB 안에서 이루어집니다. (db/01_functions.sql)
export class ApiError extends Error {
    constructor(message, code) {
        super(message);
        this.name = 'ApiError';
        this.code = code;
        this.unauthorized = code === '28000';
    }
}

export const callRpc = async (name, args = {}) => {
    if (!supabase) throw new ApiError('Supabase client not initialized');
    const { data, error } = await supabase.rpc(name, args);
    if (error) throw new ApiError(error.message, error.code);
    return data;
};
