import React from 'react';
import {
  AlertCircle,
  BookOpen,
  ClipboardCheck,
  Database,
  Home,
  Layers,
  Library,
  Moon,
  Sun,
  Target,
} from 'lucide-react';
import { NavTab } from '../types';

interface TopNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  unresolvedErrors: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenFlashcards: () => void;
  onOpenData: () => void;
  examActive: boolean;
}

const NAV_ITEMS: { id: NavTab; label: string; Icon: React.FC<{ size?: number }>; mobile?: boolean }[] = [
  { id: 'hom-nay', label: 'Hôm nay', Icon: Home, mobile: true },
  { id: 'trong-tam', label: 'Trọng tâm', Icon: Target, mobile: false },
  { id: 'ngan-hang', label: 'Ngân hàng', Icon: Library, mobile: true },
  { id: 'chuyen-de', label: 'Chuyên đề', Icon: BookOpen, mobile: true },
  { id: 'thi-thu', label: 'Thi thử', Icon: ClipboardCheck, mobile: true },
  { id: 'so-loi', label: 'Sổ lỗi', Icon: AlertCircle, mobile: true },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  unresolvedErrors,
  theme,
  onToggleTheme,
  onOpenFlashcards,
  onOpenData,
  examActive,
}) => {
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <button
            type="button"
            className="brand"
            onClick={() => onSelectTab('hom-nay')}
            aria-label="Về trang Hôm nay"
          >
            <span className="brand-mark" aria-hidden="true">11</span>
            <span className="brand-title">Toán 11 · Vào học</span>
          </button>

          <nav className="nav-tabs" aria-label="Điều hướng chính">
            {NAV_ITEMS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className="nav-tab"
                aria-current={activeTab === id ? 'page' : undefined}
                onClick={() => onSelectTab(id)}
              >
                <Icon size={16} />
                <span>{label}</span>
                {id === 'so-loi' && unresolvedErrors > 0 && (
                  <span className="nav-badge tabular" aria-label={`${unresolvedErrors} lỗi chưa sửa`}>
                    {unresolvedErrors}
                  </span>
                )}
                {id === 'thi-thu' && examActive && (
                  <span className="badge badge-warn" style={{ padding: '0 6px', fontSize: '0.68rem' }}>
                    Đang thi
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={onOpenFlashcards}
              title="Thẻ nhớ công thức"
              aria-label="Mở thẻ nhớ công thức"
            >
              <Layers size={16} />
              <span className="icon-btn-label">Thẻ nhớ</span>
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onOpenData}
              title="Sao lưu / nhập dữ liệu"
              aria-label="Quản lý dữ liệu học tập"
            >
              <Database size={16} />
              <span className="icon-btn-label">Dữ liệu</span>
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleTheme}
              title={theme === 'light' ? 'Chế độ tối' : 'Chế độ sáng'}
              aria-label={theme === 'light' ? 'Chuyển sang chế độ tối' : 'Chuyển sang chế độ sáng'}
              aria-pressed={theme === 'dark'}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          </div>
        </div>
      </header>

      <nav className="mobile-nav" aria-label="Điều hướng di động">
        {NAV_ITEMS.filter((it) => it.mobile).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className="mobile-nav-btn"
            aria-current={activeTab === id ? 'page' : undefined}
            onClick={() => onSelectTab(id)}
          >
            <Icon size={18} />
            <span>{label}</span>
            {id === 'so-loi' && unresolvedErrors > 0 && (
              <span
                className="nav-badge tabular"
                style={{ position: 'absolute', top: 2, right: '8%', fontSize: '0.6rem', minWidth: 16, height: 16, padding: '0 4px', lineHeight: '16px' }}
              >
                {unresolvedErrors > 99 ? '99+' : unresolvedErrors}
              </span>
            )}
          </button>
        ))}
      </nav>
    </>
  );
};
