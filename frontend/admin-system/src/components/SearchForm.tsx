import { SearchOutlined } from '@ant-design/icons'
import { useId, useRef } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

interface SearchFormProps {
  className?: string
}

/**
 * 搜索框。
 *
 * 输入框是非受控的，提交时才把值写进 URL 的 ?q=，
 * 这样搜索结果可以由链接分享，浏览器的后退也能恢复上一次搜索。
 */
function SearchForm({ className }: SearchFormProps) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const query = searchParams.get('q') ?? ''

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextQuery = inputRef.current?.value.trim() ?? ''
    navigate(nextQuery ? `/explore?q=${encodeURIComponent(nextQuery)}` : '/explore')
  }

  const classes = ['search-form', className].filter(Boolean).join(' ')

  return (
    <form className={classes} role="search" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor={inputId}>
        搜索帖子或作者
      </label>

      <button className="search-form__icon" type="submit" aria-label="搜索">
        <SearchOutlined aria-hidden="true" />
      </button>

      <input
        key={query}
        id={inputId}
        ref={inputRef}
        className="search-form__input"
        type="search"
        defaultValue={query}
        placeholder="搜索帖子或作者"
        autoComplete="off"
        spellCheck={false}
      />
    </form>
  )
}

export default SearchForm
