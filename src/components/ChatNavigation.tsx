import React, { useEffect, useState, useRef } from 'react'
import type { Message, Session } from '../services/chat/types.js'

interface ChatNavigationProps {
  session: Session
  visibleMessages: Message[]
}

export const ChatNavigation = ({ session, visibleMessages }: ChatNavigationProps) => {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [isHovered, setIsHovered] = useState(false) // 👈 控制悬停展开状态
  const containerRef = useRef<HTMLDivElement>(null)

  const userMessages = visibleMessages.filter((m) => m.role === 'user')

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

  // 2. 当高亮项变化时，让导航列表内部自动滚动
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

  // 3. 点击跳转并闪烁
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

  // 4. 查找修改版本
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
        right: isHovered ? '24px' : '12px', // 展开时稍微向左移动
        top: '50%',
        transform: 'translateY(-50%)',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        zIndex: 100,
        padding: isHovered ? '12px 8px' : '12px 6px',
        borderRadius: '16px',
        // 收起时背景透明，展开时白底毛玻璃
        backgroundColor: isHovered ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0)',
        backdropFilter: isHovered ? 'blur(16px)' : 'none',
        boxShadow: isHovered ? '0 4px 20px rgba(0,0,0,0.08)' : 'none',
        border: isHovered ? '1px solid rgba(0,0,0,0.05)' : '1px solid transparent',
        // 核心：宽度从细条展开为 240px
        width: isHovered ? '240px' : '20px',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        overflow: 'hidden',
        maxHeight: '60vh',
        overflowY: 'auto',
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
              justifyContent: isHovered ? 'space-between' : 'flex-end', // 不展开时，仅让短横条靠右
              padding: isHovered ? '8px 10px' : '6px 2px',
              cursor: 'pointer',
              borderRadius: '8px',
              backgroundColor: isActive && isHovered ? 'rgba(22, 119, 255, 0.05)' : 'transparent',
              transition: 'all 0.2s',
              gap: '8px',
              width: '100%',
            }}
          >
            {/* 左侧：文字和版本号（仅在悬停展开时显示） */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px', 
              flex: 1, 
              overflow: 'hidden',
              opacity: isHovered ? 1 : 0, // 平滑淡入淡出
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
                color: isActive ? '#1677ff' : '#666', // 激活时文字变蓝
                whiteSpace: 'nowrap', 
                overflow: 'hidden', 
                textOverflow: 'ellipsis',
                fontWeight: isActive ? 500 : 400
              }}>
                {msg.content || '(图片)'}
              </span>
            </div>

            {/* 右侧：短横线指示器 */}
            <div
              style={{
                width: isActive ? '16px' : '8px', // 👈 激活时小条加长
                height: '3px',
                borderRadius: '2px',
                backgroundColor: isActive ? '#1677ff' : '#d9d9d9', // 👈 激活时变蓝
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
