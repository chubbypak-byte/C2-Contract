import React from 'react';
import {
  LayoutDashboard,
  FileSpreadsheet,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  Users,
  FileCheck2,
  Clock,
  CheckCircle2,
  Lock,
  FileSearch,
} from 'lucide-react';
import { UserRole, RoleDefinition } from '../types/permissions';

export type MainNavTab = 'dashboard' | 'registry' | 'prescreen' | 'permissions';

interface SidebarProps {
  currentTab: MainNavTab;
  onSelectTab: (tab: MainNavTab) => void;
  pendingReviewCount: number;
  totalContractsCount: number;
  currentRole: RoleDefinition;
  canViewPermissions: boolean;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  pendingReviewCount,
  totalContractsCount,
  currentRole,
  canViewPermissions,
  isOpenMobile,
  onCloseMobile,
}) => {
  const navItems = [
    {
      id: 'dashboard' as MainNavTab,
      number: '1',
      title: 'Dashboard สถานะสัญญาซื้อขายไฟฟ้า',
      shortTitle: 'Dashboard สถานะสัญญา',
      description: 'ภาพรวมสถิติ ตัวชี้วัด และสถานะความคืบหน้า',
      icon: LayoutDashboard,
      badge: pendingReviewCount > 0 ? `${pendingReviewCount} รอตรวจ` : undefined,
      badgeColor: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    },
    {
      id: 'registry' as MainNavTab,
      number: '2',
      title: 'ทะเบียนสัญญาซื้อขายไฟฟ้า',
      shortTitle: 'ทะเบียนสัญญาไฟฟ้า',
      description: 'ตารางข้อมูลผู้ใช้ไฟ กรอง ค้นหา อัพโหลด ตรวจสอบ',
      icon: FileSpreadsheet,
      badge: `${totalContractsCount} สัญญา`,
      badgeColor: 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    },
    {
      id: 'prescreen' as MainNavTab,
      number: '3',
      title: 'ผู้ช่วย Pre-screen เอกสารสัญญา',
      shortTitle: 'Pre-screen เอกสารสัญญา',
      description: 'คัดกรอง 5 ข้อ จุดบังคับ ลายเซ็น ค้ำประกัน และ POA',
      icon: FileSearch,
      badge: 'AI',
      badgeColor: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    },
    {
      id: 'permissions' as MainNavTab,
      number: '4',
      title: 'การกำหนดสิทธิ์',
      shortTitle: 'การกำหนดสิทธิ์ผู้ใช้',
      description: 'กำหนดสิทธิ์อัพโหลด แก้ไข ลบ ตรวจสอบ และดูรายละเอียด',
      icon: ShieldCheck,
      badge: 'RBAC',
      badgeColor: 'bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-800',
    },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed lg:sticky top-16 left-0 z-40 h-[calc(100vh-4rem)] w-72 bg-white dark:bg-slate-900 border-r border-sky-100/80 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 space-y-6 overflow-y-auto flex-1">
          {/* Section Label */}
          <div>
            <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-3 mb-2 flex items-center justify-between">
              <span>เมนูหลักระบบสัญญา</span>
              <span className="text-[10px] bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 px-1.5 py-0.5 rounded border border-sky-100 dark:border-sky-800">
                4 เมนู
              </span>
            </div>

            <nav className="space-y-1.5" aria-label="แถบเมนูด้านซ้าย">
              {navItems.map((item) => {
                const isActive = currentTab === item.id;
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelectTab(item.id);
                      onCloseMobile?.();
                    }}
                    className={`w-full text-left p-3 rounded-xl transition-all duration-150 flex items-start gap-3 cursor-pointer group relative ${
                      isActive
                        ? 'bg-gradient-to-r from-sky-500 to-cyan-500 dark:from-sky-600 dark:to-cyan-600 text-white shadow-sm shadow-sky-200 dark:shadow-none font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-sky-50/70 dark:hover:bg-slate-800 hover:text-sky-800 dark:hover:text-sky-300'
                    }`}
                  >
                    {/* Item Number Tag */}
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-sky-100 dark:group-hover:bg-slate-700 group-hover:text-sky-700 dark:group-hover:text-sky-300'
                      }`}
                    >
                      {item.number}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-sm truncate leading-snug">
                          {item.shortTitle}
                        </span>
                        {item.badge && (
                          <span
                            className={`text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0 border ${
                              isActive
                                ? 'bg-white/20 text-white border-white/30'
                                : `${item.badgeColor}`
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-[11px] line-clamp-1 mt-0.5 ${
                          isActive ? 'text-sky-100 font-normal' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {item.description}
                      </p>
                    </div>

                    {isActive && (
                      <ChevronRight className="w-4 h-4 text-white shrink-0 self-center" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Sidebar Footer info */}
        <div className="p-3.5 border-t border-sky-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-700 dark:text-slate-300">การไฟฟ้าส่วนภูมิภาค</span>
          </div>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">ระบบจัดเก็บและติดตามสัญญาซื้อขายไฟฟ้า</p>
        </div>
      </aside>
    </>
  );
};
