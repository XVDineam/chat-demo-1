import React, { useEffect, useState, useRef, useMemo } from 'react'
import type { Message, Session } from '../services/chat/types.js'

interface ChatNavigationProps {
  session: Session
  visibleMessages: Message[]
}

export const ChatNavigation = ({ session, visibleMessages }: ChatNavigationProps) => {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [isHovered, setIsHovered] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // 👈 修复 2：用 useMemo 缓存过滤结果，防止每次渲染都触发 Observer 重建导致高亮失效
  const userMessages = useMemo(() => {
    return visibleMessages.filter((m) => m.role === 'user')
  }, [visibleMessages])

  // 1. 监听滚动，高亮当前阅读位置
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id.replace('msg-', '')
            setActiveId(id)
          }
        })
      },
      { rootMargin: '0px 0px -60% 0px', threshold: 0 }
    )

    userMessages.forEach((msg) => {
      const el = document.getElementById(`msg-${msg.id}`)
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [userMessages])

  // 2. 自动滚动
  useEffect(() => {
    if (!activeId || !containerRef.current) return
    const container = containerRef.current
    const activeEl = container.querySelector(`[data-nav-id="${activeId}"]`) as HTMLElement
    if (activeEl) {
      const containerRect = container.getBoundingClientRect()
      const activeRect = activeEl.getBoundingClientRect()
      if (activeRect.top < containerRect.top) {
        container.scrollTop -= (containerRect.top - activeRect.top)
      } else if (activeRect.bottom > containerRect.bottom) {
        container.scrollTop += (activeRect.bottom - containerRect.bottom)
      }
    }
  }, [activeId])

  // 3. 点击跳转
  const handleJump = (id: string) => {
    const el = document.getElementById(`msg-${id}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el.style.transition = 'background-color 0.3s'
      el.style.backgroundColor = 'rgba(22, 119, 255, 0.15)' 
      setTimeout(() => {
        el.style.backgroundColor = ''
      }, 1000)
    }
  }

  const getAlternatives = (msgId: string) => {
    const target = session.messages.find(m => m.id === msgId)
    if (!target) return []
    return session.messages.filter(m => m.role === 'user' && m.parentId === target.parentId)
  }

  if (userMessages.length < 2) return null

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        position: 'fixed',
        right: isHovered ? '24px' : '12px',
        top: '50%',
        transform: 'translateY(-50%)',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        zIndex: 100,
        padding: isHovered ? '12px 8px' : '12px 6px',
        borderRadius: '16px',
        backgroundColor: isHovered ? 'rgba(255, 255, 255, 0.95)' : 'transparent',
        backdropFilter: isHovered ? 'blur(16px)' : 'none',
        boxShadow: isHovered ? '0 4px 20px rgba(0,0,0,0.08)' : 'none',
        border: isHovered ? '1px solid rgba(0,0,0,0.05)' : '1px solid transparent',
        width: isHovered ? '240px' : '20px',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        maxHeight: '60vh',
        
        // 👈 修复 1：精准控制 Overflow，解决外观变形和横向滚动条问题
        overflowX: 'hidden',
        overflowY: isHovered ? 'auto' : 'hidden',
        scrollbarWidth: 'thin'
      }}
    >
      {userMessages.map((msg) => {
        const alternatives = getAlternatives(msg.id)
        const hasAlternatives = alternatives.length > 1
        const altIndex = hasAlternatives ? alternatives.findIndex(a => a.id === msg.id) + 1 : 0
        const isActive = activeId === msg.id

        return (
          <div
            key={msg.id}
            data-nav-id={msg.id}
            onClick={() => handleJump(msg.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: isHovered ? 'space-between' : 'flex-end',
              padding: isHovered ? '8px 10px' : '6px 2px',
              cursor: 'pointer',
              borderRadius: '8px',
              backgroundColor: isActive && isHovered ? 'rgba(22, 119, 255, 0.05)' : 'transparent',
              transition: 'all 0.2s',
              gap: '8px',
              width: '100%',
            }}
          >
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px', 
              flex: 1, 
              overflow: 'hidden',
              opacity: isHovered ? 1 : 0,
              transition: 'opacity 0.2s',
              pointerEvents: isHovered ? 'auto' : 'none'
            }}>
              {hasAlternatives && (
                <span style={{ 
                  fontSize: '10px', 
                  backgroundColor: '#f0f0f0', 
                  color: '#888', 
                  padding: '2px 6px', 
                  borderRadius: '10px',
                  flexShrink: 0
                }}>
                  {altIndex}/{alternatives.length}
                </span>
              )}
              <span style={{ 
                fontSize: '13px', 
                color: isActive ? '#1677ff' : '#666',
                whiteSpace: 'nowrap', 
                overflow: 'hidden', 
                textOverflow: 'ellipsis',
                fontWeight: isActive ? 500 : 400
              }}>
                {msg.content || '(图片)'}
              </span>
            </div>

            <div
              style={{
                width: isActive ? '16px' : '8px',
                height: '3px',
                borderRadius: '2px',
                backgroundColor: isActive ? '#1677ff' : '#d9d9d9', 
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                flexShrink: 0
              }}
            />
          </div>
        )
      })}
    </div>
  )
}
