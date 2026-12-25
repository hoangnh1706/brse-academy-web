"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "@/i18n/locale";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { Brand } from "./Brand";
import {
  groups,
  pathFor,
  topics,
  extra,
  itemIcons,
  Topic,
} from "@/academy/nav";
import { useAuthStore } from "@/store/useAuthStore";

export function Sidebar({
  mobile = false,
  onNavigate,
}: { mobile?: boolean; onNavigate?: () => void } = {}) {
  const tr = useTranslation();
  const path = usePathname();
  const userRole = useAuthStore((s) => s.user?.role);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [flyoutTop, setFlyoutTop] = useState<number>(72);
  const railRef = useRef<HTMLElement>(null);

  const active = (url: string) => path === url || path.startsWith(url + "/");

  useEffect(() => {
    setOpenGroup(null);
  }, [path]);

  useEffect(() => {
    if (!openGroup || mobile) return;
    const onDown = (e: MouseEvent) => {
      if (railRef.current && !railRef.current.contains(e.target as Node)) {
        setOpenGroup(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [openGroup, mobile]);

  // Mobile slide-out drawer retains clean accordion menu
  if (mobile) {
    return (
      <aside className="station-nav w-64">
        <Brand />
        <nav aria-label={tr("Điều hướng học tập")} key={path}>
          {groups.map(({ title, icon: Icon, to, items }) =>
            to ? (
              <Link
                href={to}
                key={title}
                onClick={onNavigate}
                aria-current={active(to) ? "page" : undefined}
              >
                <Icon />
                {tr(title)}
              </Link>
            ) : (
              <details
                key={title}
                open={items?.some((id) => active(pathFor(id)))}
              >
                <summary>
                  <Icon />
                  {tr(title)}
                  <ChevronDown className="ml-auto" />
                </summary>
                {items?.map((id) => {
                  const SubIcon = itemIcons[id] || Layers;
                  return (
                    <Link
                      prefetch={false}
                      key={id}
                      href={pathFor(id)}
                      onClick={onNavigate}
                      aria-current={active(pathFor(id)) ? "page" : undefined}
                    >
                      <SubIcon size={15} />
                      {tr(extra[id] || topics[id as Topic])}
                    </Link>
                  );
                })}
              </details>
            ),
          )}
          {userRole === "admin" && (
            <Link
              href="/admin"
              onClick={onNavigate}
              aria-current={active("/admin") ? "page" : undefined}
            >
              <ShieldCheck />
              {tr("Quản trị")}
            </Link>
          )}
        </nav>
      </aside>
    );
  }

  const activeFlyoutGroup = groups.find((g) => g.title === openGroup);

  // Desktop Compact Icon-Rail (inspired by reference images)
  return (
    <aside
      ref={railRef}
      className="station-rail hidden lg:flex fixed inset-y-0 left-0 w-[92px] z-40"
    >
      <div className="station-rail-brand">
        <Brand />
      </div>

      <nav className="station-rail-nav" aria-label={tr("Điều hướng học tập")}>
        {groups.map(({ title, icon: Icon, to, items }) => {
          const isActive = to
            ? active(to)
            : Boolean(items?.some((id) => active(pathFor(id))));
          const isOpen = openGroup === title;

          if (to) {
            return (
              <Link
                key={title}
                href={to}
                className={`rail-item ${isActive ? "is-active" : ""}`}
                aria-current={isActive ? "page" : undefined}
                title={tr(title)}
              >
                <Icon className="rail-icon" />
                <span>{tr(title)}</span>
              </Link>
            );
          }

          return (
            <button
              key={title}
              type="button"
              className={`rail-item ${isActive || isOpen ? "is-active" : ""}`}
              aria-expanded={isOpen}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const maxTop = Math.max(16, window.innerHeight - 320);
                setFlyoutTop(Math.min(Math.max(12, rect.top - 8), maxTop));
                setOpenGroup((prev) => (prev === title ? null : title));
              }}
              title={tr(title)}
            >
              <Icon className="rail-icon" />
              <span>{tr(title)}</span>
              <ChevronRight className="rail-arrow" />
            </button>
          );
        })}

        {userRole === "admin" && (
          <Link
            href="/admin"
            className={`rail-item ${active("/admin") ? "is-active" : ""}`}
            aria-current={active("/admin") ? "page" : undefined}
            title={tr("Quản trị người dùng")}
          >
            <ShieldCheck className="rail-icon" />
            <span>{tr("Quản trị")}</span>
          </Link>
        )}
      </nav>

      {/* Roll-out Floating Submenu Tray */}
      {activeFlyoutGroup?.items && (
        <div
          className="station-flyout"
          style={{ top: flyoutTop }}
          role="menu"
        >
          <div className="station-flyout-head">
            <activeFlyoutGroup.icon size={16} />
            <span>{tr(activeFlyoutGroup.title)}</span>
          </div>
          <div className="station-flyout-grid">
            {activeFlyoutGroup.items.map((id) => {
              const SubIcon = itemIcons[id] || Layers;
              const href = pathFor(id);
              const subActive = active(href);
              return (
                <Link
                  key={id}
                  href={href}
                  prefetch={false}
                  onClick={() => setOpenGroup(null)}
                  className={`station-flyout-tile ${subActive ? "is-active" : ""}`}
                >
                  <SubIcon size={20} />
                  <span>{tr(extra[id] || topics[id as Topic])}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
