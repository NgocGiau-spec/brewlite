"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { setMenuQuery, useMenuView } from "../../lib/menu-view";

const links = [
  { href: "/", label: "TRANG CHỦ" },
  { href: "/menu", label: "THỰC ĐƠN" },
];

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M8 4c-1.6 2.4-1.6 5.6 0 8M12 4c-1.6 2.4-1.6 5.6 0 8M16 4c-1.6 2.4-1.6 5.6 0 8" />
        <path d="M5 15h14a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}

function HeaderSearch() {
  const pathname = usePathname() ?? "";
  const { query } = useMenuView();

  return (
    <form
      action="/menu"
      className="header-search header-search-inline"
      role="search"
      onSubmit={(event) => {
        if (pathname === "/menu") event.preventDefault();
      }}
    >
      <label className="visually-hidden" htmlFor="header-search">
        Tìm đồ uống
      </label>
      <button type="submit" aria-label="Tìm đồ uống">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4" />
        </svg>
      </button>
      <input
        id="header-search"
        name="q"
        type="search"
        value={query}
        placeholder="TÌM ĐỒ UỐNG"
        onChange={(event) => setMenuQuery(event.target.value)}
      />
    </form>
  );
}

export function Header() {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState(false);

  function current(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Chính">
        <div className="nav-row shop-nav">
          <Link className="navbar-brand" href="/" onClick={() => setOpen(false)}>
            <BrandMark />
            BrewLite
          </Link>
          <div id="nav-menu" className={`nav-panel${open ? " open" : ""}`}>
            <ul className="nav-list">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    className={`nav-link${current(link.href) ? " active" : ""}`}
                    href={link.href}
                    onClick={() => setOpen(false)}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="nav-tools">
            <HeaderSearch />
            <button
              className="navbar-toggler"
              type="button"
              aria-expanded={open}
              aria-controls="nav-menu"
              aria-label={open ? "Đóng menu" : "Mở menu"}
              onClick={() => setOpen((value) => !value)}
            >
              <span className="hamburger">
                <span />
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
}

export function BrandLockup() {
  return (
    <span className="footer-brand">
      <BrandMark />
      BrewLite
    </span>
  );
}
