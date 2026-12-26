import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { create } from 'zustand';
import { MOCK_SCENARIO, WRITE_SCENARIO, type MockScenario } from './mockData';

interface Demo {
  read: MockScenario;
  write: MockScenario;
  single: boolean;
  change: (value: Partial<Pick<Demo, 'read' | 'write' | 'single'>>) => void;
}
// 只保存演示开关，数据交给 Query 缓存。
export const useDemo = create<Demo>((set) => ({
  read: MOCK_SCENARIO,
  write: WRITE_SCENARIO ?? MOCK_SCENARIO,
  single: false,
  change: (value) => set(value),
}));

/** 页面错误重试会在本页恢复正常数据，保留首页选择，方便重复演示。 */
export function useDemoQuery<T>(
  name: string,
  load: (options: { scenario: MockScenario }) => Promise<T>,
  variant = '',
) {
  const read = useDemo((state) => state.read);
  const [recovered, setRecovered] = useState(false);
  const scenario = recovered ? 'success' : read;
  const key = ['d', name, scenario, variant] as const;
  const query = useQuery({
    queryKey: key,
    queryFn: () => load({ scenario }),
    retry: false,
    staleTime: 0,
    ...(scenario === 'success' ? {} : { gcTime: 0 }),
  });
  function retry() {
    if (scenario === 'success') void query.refetch();
    else setRecovered(true);
  }
  return { ...query, key, retry };
}

/** 读取当前写入场景，调用方重试时使用正常场景。 */
export function useWriteScenario() {
  return useDemo((state) => state.write);
}
