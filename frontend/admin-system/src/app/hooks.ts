import { useDispatch, useSelector } from 'react-redux'

import type { AppDispatch, RootState } from './store'

// 带有正确类型的 dispatch，比直接 useDispatch() 更安全
export const useAppDispatch = useDispatch.withTypes<AppDispatch>()

// 带有正确类型的 useSelector
export const useAppSelector = useSelector.withTypes<RootState>()