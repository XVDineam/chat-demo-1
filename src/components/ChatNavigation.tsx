import React, { useEffect, useState, useRef } from 'react'
import type { Message, Session } from '../services/chat/types.js'
import { getVisibleMessages } from '../services/chat/branches.js'

interface ChatNavigationProps {
  session: Session
  visibleMessages: Message[]
}

export const ChatNavigation = ({ session, visibleMessages }: ChatNavigationProps) => {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [hoveredMsg, setHoveredMsg] = useState<Message | null>(null)
  const hoverTimer = useRef<NodeJS.Timeout>()

  // 获取当前视图中所有的用户提问
  const userMessages = visibleMessages.filter((m) => m.role === 'user')

  // 监听滚动，高亮当前阅读位置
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

  // 点击跳转并闪烁高亮
  const handleJump = (id: string) => {
    const el = document.getElementById(`msg-${id}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el.style.transition = 'background-color 0.3s'
      el.style.backgroundColor = 'rgba(22, 119, 255, 0.15)' 
      setTimeout(() => {
        el.style.backgroundColor = ''
      }, 1500)
    }
  }

  // 获取当前消息的“所有修改版本” (通过查找相同 parentId 的兄弟节点)
  const getAlternatives = (msgId: string) => {
    const target = session.messages.find(m => m.id === msgId)
    if (!target) return []
    return session.messages.filter(
      m => m.role === 'user' && m.parentId === target.parentId
    )
  }

  if (userMessages.length < 2) return null // 只有 1 个提问时不显示

  return (
    <div
      style={{
        position: 'fixed',
        right: '24px',
        top: '50%',
        transform: 'translateY(-50%)',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        zIndex: 100,
        padding: '16px 12px',
        borderRadius: '24px',
        backgroundColor: 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
        border: '1px solid rgba(0,0,0,0.05)',
      }}
    >
      {userMessages.map((msg) => {
        const alternatives = getAlternatives(msg.id)
        const hasAlternatives = alternatives.length > 1
        const isActive = activeId === msg.id

        return (
          <div
            key={msg.id}
            style={{ position: 'relative', display: 'flex', alignItems: 'center', height: '12px' }}
            onMouseEnter={() => {
              clearTimeout(hoverTimer.current)
              setHoveredMsg(msg)
            }}
            onMouseLeave={() => {
              hoverTimer.current = setTimeout(() => setHoveredMsg(null), 150)
            }}
          >
            {/* 白底黑字悬浮卡片 */}
            {hoveredMsg?.id === msg.id && (
              <div
                style={{
                  position: 'absolute',
                  right: '30px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 'max-content',
                  maxWidth: '300px',
                  padding: '12px 16px',
                  backgroundColor: '#ffffff',
                  color: '#333333',
                  fontSize: '13px',
                  borderRadius: '8px',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
                  border: '1px solid #eaeaea',
                  pointerEvents: 'none',
                  zIndex: 101,
                }}
              >
                {/* 版本标识 */}
                {hasAlternatives ? (
                  <div style={{ marginBottom: '8px', borderBottom: '1px solid #f0f0f0', paddingBottom: '8px' }}>
                    <div style={{ color: '#1677ff', fontSize: '12px', fontWeight: 'bold', marginBottom: '4px' }}>
                      包含 {alternatives.length} 个版本：
                    </div>
                    {alternatives.map((alt, idx) => (
                      <div key={alt.id} style={{ marginTop: '6px', color: alt.id === msg.id ? '#333' : '#888', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '260px' }}>
                        <span style={{ color: '#aaa', marginRight: '4px' }}>版本 {idx + 1}:</span>
                        {alt.content.slice(0, 20)}{alt.content.length > 20 ? '...' : ''}
                      </div>
                    ))}
                  </div>
                ) : null}

                {/* 主内容 */}
                <div style={{ lineHeight: '1.5', wordBreak: 'break-word', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {msg.content || '(无文本内容)'}
                </div>

                {/* 右侧小箭头 */}
                <div style={{ 
                  position: 'absolute', right: '-5px', top: '50%', transform: 'translateY(-50%) rotate(45deg)', 
                  width: '8px', height: '8px', backgroundColor: '#ffffff', borderTop: '1px solid #eaeaea', borderRight: '1px solid #eaeaea' 
                }} />
              </div>
            )}

            {/* 导航点 UI */}
            <div
              onClick={() => handleJump(msg.id)}
              style={{
                position: 'relative',
                width: isActive ? '18px' : '10px',
                height: '6px',
                borderRadius: '3px',
                backgroundColor: isActive ? '#1677ff' : '#d9d9d9',
                cursor: 'pointer',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
              }}
            >
              {hasAlternatives && (
                <div style={{
                  position: 'absolute',
                  right: '-6px',
                  width: '4px',
                  height: '4px',
                  borderRadius: '50%',
                  backgroundColor: isActive ? '#1677ff' : '#bfbfbf',
                }} />
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
