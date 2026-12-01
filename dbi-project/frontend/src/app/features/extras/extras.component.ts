import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { CartService } from '../../core/cart.service';
import { colorToCss } from '../../core/colors';
import { errorMessage } from '../../core/error';
import { Accessory, Flower } from '../../core/models';

type FlowerKind = 'rose' | 'peony' | 'tulip' | 'lily' | 'sweetpea' | 'feverfew' | 'babysbreath' | 'sunflower' | 'generic';
type AccessoryKind = 'vase' | 'ribbon' | 'card' | 'gift';

/** Same name-based lookup the bouquet builder uses, so a flower looks the same on both pages. */
function flowerKind(name: string): FlowerKind {
  const n = name.toLowerCase().replace(/[^a-zäöüß]/g, '');
  const has = (...words: string[]) => words.some(w => n.includes(w));
  if (has('babysbreath', 'babybreath', 'gypsophila', 'schleierkraut')) return 'babysbreath';
  if (has('sweetpea', 'wicke')) return 'sweetpea';
  if (has('feverfew', 'mutterkraut', 'matricaria', 'daisy', 'margerite', 'gänseblümchen')) return 'feverfew';
  if (has('sunflower', 'sonnenblume', 'helianthus')) return 'sunflower';
  if (has('peon', 'pfingstrose')) return 'peony';
  if (has('rose')) return 'rose';
  if (has('tulip', 'tulpe')) return 'tulip';
  if (has('lily', 'lilies', 'lilie')) return 'lily';
  return 'generic';
}

/** Picks an icon from the accessory's type or name (English and German). Anything unknown gets a gift box. */
function accessoryKind(a: Accessory): AccessoryKind {
  const text = ((a.accessoryType ?? a.type ?? '') + ' ' + a.name).toLowerCase();
  if (text.includes('vase')) return 'vase';
  if (text.includes('ribbon') || text.includes('band') || text.includes('schleife')) return 'ribbon';
  if (text.includes('card') || text.includes('karte')) return 'card';
  return 'gift';
}

/** The extras page: accessories (vase, ribbon, ...) and single flowers that go into the cart. */
@Component({
  selector: 'app-extras',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  template: `
    <svg class="sprite" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <!-- shading: stems/petals darker at the base, lighter at the tip -->
        <linearGradient id="petalShade" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stop-color="#000" stop-opacity=".3"/>
          <stop offset=".5" stop-color="#000" stop-opacity="0"/>
          <stop offset="1" stop-color="#fff" stop-opacity=".35"/>
        </linearGradient>
        <!-- shading for round shapes: light from the top left -->
        <radialGradient id="roundShade" cx=".35" cy=".3" r=".85">
          <stop offset="0" stop-color="#fff" stop-opacity=".4"/>
          <stop offset=".45" stop-color="#fff" stop-opacity="0"/>
          <stop offset="1" stop-color="#000" stop-opacity=".32"/>
        </radialGradient>
        <!-- slightly wobbly edges so it looks drawn, not computed -->
        <filter id="paint" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" result="noise"/>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.5" xChannelSelector="R" yChannelSelector="G"/>
        </filter>

        <!-- ===== the flowers (drawn once, coloured with currentColor) ===== -->
        <g id="k-rose">
          @for (a of angles5; track a) {
            <g [attr.transform]="'rotate(' + (a + 36) + ')'">
              <circle cx="0" cy="-6" r="5.2" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
              <circle cx="0" cy="-6" r="5.2" fill="#000" fill-opacity=".24"/>
            </g>
          }
          <circle r="8.2" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
          <circle r="8.2" fill="url(#roundShade)"/>
          <path d="M0 0 C2 -1 3 1 1 2.5 C-2 4 -5 1 -4 -2 C-3 -6 3 -7 6 -3 C8 1 5 7 0 7.5 C-6 8 -9 2 -8 -3" fill="none" stroke="#000" stroke-opacity=".32" stroke-width=".9" stroke-linecap="round"/>
        </g>

        <g id="k-peony">
          @for (a of angles8; track a) {
            <g [attr.transform]="'rotate(' + a + ')'">
              <circle cx="0" cy="-6.5" r="5" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
              <circle cx="0" cy="-6.5" r="5" fill="#000" fill-opacity=".24"/>
            </g>
          }
          @for (a of angles5; track a) {
            <g [attr.transform]="'rotate(' + (a + 20) + ')'">
              <circle cx="0" cy="-3.4" r="4.4" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
              <circle cx="0" cy="-3.4" r="4.4" fill="url(#roundShade)"/>
            </g>
          }
          <circle r="3" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
          <circle r="3" fill="url(#roundShade)"/>
          <path d="M-1.8 0.5 Q0 -2 1.8 0.5" fill="none" stroke="#000" stroke-opacity=".32" stroke-width=".9" stroke-linecap="round"/>
        </g>

        <g id="k-tulip">
          <path d="M-4 -4 Q-4 -14 0 -17 Q4 -14 4 -4 Z" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
          <path d="M-4 -4 Q-4 -14 0 -17 Q4 -14 4 -4 Z" fill="#000" fill-opacity=".24"/>
          <path d="M-8 -2 Q-9 -12 -4 -14 Q0 -8 0 -8 Q0 -8 4 -14 Q9 -12 8 -2 Q6 8 0 9 Q-6 8 -8 -2 Z" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
          <path d="M-8 -2 Q-9 -12 -4 -14 Q0 -8 0 -8 Q0 -8 4 -14 Q9 -12 8 -2 Q6 8 0 9 Q-6 8 -8 -2 Z" fill="url(#petalShade)"/>
          <path d="M-3 8.5 Q-2.5 -3 0 -8 Q2.5 -3 3 8.5" fill="none" stroke="#000" stroke-opacity=".32" stroke-width=".9" stroke-linecap="round"/>
        </g>

        <g id="k-lily">
          @for (a of angles3; track a) {
            <g [attr.transform]="'rotate(' + (a + 60) + ')'">
              <path d="M0 0 Q-4.5 -6 0 -14 Q4.5 -6 0 0 Z" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
              <path d="M0 0 Q-4.5 -6 0 -14 Q4.5 -6 0 0 Z" fill="#000" fill-opacity=".24"/>
            </g>
          }
          @for (a of angles3; track a) {
            <g [attr.transform]="'rotate(' + a + ')'">
              <path d="M0 0 Q-4.5 -6 0 -14 Q4.5 -6 0 0 Z" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
              <path d="M0 0 Q-4.5 -6 0 -14 Q4.5 -6 0 0 Z" fill="url(#petalShade)"/>
              <path d="M0 -2 L0 -10" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".6" stroke-linecap="round"/>
            </g>
          }
          <circle r="1.8" fill="#000" fill-opacity=".24"/>
          @for (a of angles3; track a) {
            <g [attr.transform]="'rotate(' + (a + 30) + ')'">
              <path d="M0 0 L0 -6" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".6" stroke-linecap="round"/>
              <circle cx="0" cy="-6.5" r="1" fill="#7a3b1d"/>
            </g>
          }
        </g>

        <g id="k-sweetpea">
          <path d="M0 3 Q-6 11 0 12 Q6 11 0 3 Z" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
          <path d="M0 3 Q-6 11 0 12 Q6 11 0 3 Z" fill="#000" fill-opacity=".24"/>
          <path d="M0 3 Q-15 0 -11 -9 Q-4 -14 0 -3 Z" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
          <path d="M0 3 Q-15 0 -11 -9 Q-4 -14 0 -3 Z" fill="url(#petalShade)"/>
          <path d="M0 3 Q15 0 11 -9 Q4 -14 0 -3 Z" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
          <path d="M0 3 Q15 0 11 -9 Q4 -14 0 -3 Z" fill="url(#petalShade)"/>
          <path d="M-6 -4 Q-4 -8 -2 -4 M6 -4 Q4 -8 2 -4" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".6" stroke-linecap="round"/>
        </g>

        <g id="k-babysbreath">
          @for (d of babyDots; track $index) {
            <path [attr.d]="'M0 0 L' + d.x + ' ' + d.y" fill="none" stroke="#6fae7a" stroke-width=".7" stroke-linecap="round"/>
            <circle [attr.cx]="d.x" [attr.cy]="d.y" r="2" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
            <circle [attr.cx]="d.x" [attr.cy]="d.y" r="2" fill="url(#roundShade)"/>
          }
        </g>

        <g id="k-feverfew">
          @for (a of angles10; track a) {
            <g [attr.transform]="'rotate(' + (a + 18) + ')'">
              <ellipse cx="0" cy="-6.5" rx="2" ry="4.2" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
              <ellipse cx="0" cy="-6.5" rx="2" ry="4.2" fill="#000" fill-opacity=".24"/>
            </g>
          }
          @for (a of angles10; track a) {
            <g [attr.transform]="'rotate(' + a + ')'">
              <ellipse cx="0" cy="-6.5" rx="2" ry="4.2" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
              <ellipse cx="0" cy="-6.5" rx="2" ry="4.2" fill="url(#petalShade)"/>
            </g>
          }
          <circle r="3" fill="#f3cf6e"/>
          <circle r="3" fill="url(#roundShade)"/>
        </g>

        <g id="k-sunflower">
          @for (a of angles10; track a) {
            <g [attr.transform]="'rotate(' + (a + 18) + ')'">
              <ellipse cx="0" cy="-8" rx="2.4" ry="5" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
              <ellipse cx="0" cy="-8" rx="2.4" ry="5" fill="#000" fill-opacity=".24"/>
            </g>
          }
          @for (a of angles10; track a) {
            <g [attr.transform]="'rotate(' + a + ')'">
              <ellipse cx="0" cy="-7" rx="2.4" ry="4.6" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
              <ellipse cx="0" cy="-7" rx="2.4" ry="4.6" fill="url(#petalShade)"/>
            </g>
          }
          <circle r="4.2" fill="#5a3418"/>
          <circle r="4.2" fill="url(#roundShade)"/>
        </g>

        <g id="k-generic0">
          @for (a of angles5; track a) {
            <g [attr.transform]="'rotate(' + a + ')'">
              <ellipse cx="0" cy="-5.5" rx="4.2" ry="5.5" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
              <ellipse cx="0" cy="-5.5" rx="4.2" ry="5.5" fill="url(#petalShade)"/>
            </g>
          }
          <circle r="2.4" fill="#f3cf6e"/>
        </g>

        <g id="k-generic1">
          @for (a of angles8; track a) {
            <g [attr.transform]="'rotate(' + a + ')'">
              <ellipse cx="0" cy="-6" rx="2.6" ry="6" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
              <ellipse cx="0" cy="-6" rx="2.6" ry="6" fill="url(#petalShade)"/>
            </g>
          }
          <circle r="2.4" fill="#f3cf6e"/>
        </g>

        <g id="k-generic2">
          @for (a of angles6; track a) {
            <g [attr.transform]="'rotate(' + a + ')'">
              <circle cx="0" cy="-5.5" r="4.6" fill="currentColor" stroke="#000" stroke-opacity=".14" stroke-width=".5"/>
              <circle cx="0" cy="-5.5" r="4.6" fill="url(#roundShade)"/>
            </g>
          }
          <circle r="2.6" fill="#f3cf6e"/>
        </g>

        <!-- ===== accessory icons (drawn about the middle of a -50..50 box) ===== -->
        <g id="a-vase">
          <path d="M-4 -12 Q-12 -26 -20 -36" fill="none" stroke="#6fae7a" stroke-width="2" stroke-linecap="round"/>
          <path d="M0 -12 Q0 -28 2 -42" fill="none" stroke="#6fae7a" stroke-width="2" stroke-linecap="round"/>
          <path d="M4 -12 Q14 -24 22 -32" fill="none" stroke="#6fae7a" stroke-width="2" stroke-linecap="round"/>
          <circle cx="-20" cy="-36" r="6" fill="#e8a2bb"/>
          <circle cx="2" cy="-42" r="6.5" fill="#d9697b"/>
          <circle cx="22" cy="-32" r="5.5" fill="#e9b829"/>
          <path d="M-12 -18 Q-12 -6 -24 6 Q-32 18 -22 36 Q-18 44 0 44 Q18 44 22 36 Q32 18 24 6 Q12 -6 12 -18 Z" fill="rgba(244,237,223,.16)" stroke="rgba(244,237,223,.75)" stroke-width="1.6"/>
          <ellipse cx="0" cy="-18" rx="12" ry="3.5" fill="rgba(244,237,223,.25)" stroke="rgba(244,237,223,.75)" stroke-width="1.2"/>
          <path d="M-17 10 Q-21 22 -15 33" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="2" stroke-linecap="round"/>
        </g>

        <g id="a-ribbon">
          <g transform="translate(0 -14)">
            <path d="M-3 4 L-22 44 L-11 39 L-7 47 L4 6 Z" fill="#d98fa3"/>
            <path d="M3 4 L22 44 L11 39 L7 47 L-4 6 Z" fill="#e7a9b6"/>
            <path d="M0 0 C-8 -18 -36 -16 -34 -1 C-32 14 -10 11 0 0 Z" fill="#e7a9b6"/>
            <path d="M0 0 C8 -18 36 -16 34 -1 C32 14 10 11 0 0 Z" fill="#f0bfca"/>
            <path d="M-2 0 C-13 -9 -25 -8 -27 -1 M2 0 C13 -9 25 -8 27 -1" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1" stroke-linecap="round"/>
            <rect x="-6" y="-6" width="12" height="13" rx="3.5" fill="#d98fa3"/>
          </g>
        </g>

        <g id="a-card">
          <g transform="rotate(-8)">
            <rect x="-28" y="-36" width="56" height="72" rx="6" fill="#f4eddf"/>
            <rect x="-28" y="-36" width="56" height="72" rx="6" fill="none" stroke="rgba(0,0,0,.15)"/>
            <path d="M0 6 C-14 -4 -12 -18 -4 -18 C-1 -18 0 -15 0 -14 C0 -15 1 -18 4 -18 C12 -18 14 -4 0 6 Z" fill="#d9697b"/>
            <path d="M-16 18 H16 M-12 25 H12" fill="none" stroke="rgba(31,26,22,.3)" stroke-width="2" stroke-linecap="round"/>
          </g>
        </g>

        <g id="a-gift">
          <rect x="-28" y="-6" width="56" height="42" rx="5" fill="#5f9f6e"/>
          <rect x="-32" y="-18" width="64" height="16" rx="4" fill="#74b684"/>
          <rect x="-5" y="-18" width="10" height="54" fill="#f4eddf"/>
          <path d="M0 -18 C-6 -34 -22 -32 -18 -22 C-15 -16 -3 -18 0 -18 Z M0 -18 C6 -34 22 -32 18 -22 C15 -16 3 -18 0 -18 Z" fill="#f4eddf"/>
        </g>
      </defs>
    </svg>

    <header class="page-head">
      <div>
        <h1>Add some <em>extras</em></h1>
        <p class="muted">A vase, a ribbon or a few single flowers to make your order complete.</p>
      </div>
      <div class="head-actions">
        <a class="btn ghost" routerLink="/builder">Back to the builder</a>
        <a class="btn" routerLink="/checkout">Go to checkout</a>
      </div>
    </header>

    @if (error(); as e) { <div class="alert error">{{ e }}</div> }

    <!-- ===== accessories ===== -->
    <section class="block">
      <div class="section-head">
        <div>
          <p class="eyebrow">Step one</p>
          <h2>Vases &amp; <em>accessories</em></h2>
        </div>
      </div>

      <div class="grid">
        @for (a of accessories(); track a.id) {
          <article class="item" [class.selected]="inCart(a.id) > 0">
            <div class="art-wrap" (click)="addAccessory(a)">
              <svg viewBox="-50 -50 100 100" class="icon" aria-hidden="true">
                <use [attr.href]="'#a-' + accessoryKind(a)"/>
              </svg>

              @if (inCart(a.id) > 0) {
                <span class="tag count corner">{{ inCart(a.id) }} in cart</span>
              }

              <div class="ctrl" (click)="$event.stopPropagation()">
                <button type="button" class="add-round" (click)="addAccessory(a)"
                        [attr.aria-label]="'Add ' + a.name + ' to cart'">+</button>
              </div>
            </div>

            <div class="info">
              <div class="title-row">
                <h3>{{ a.name }}</h3>
                <span class="price">{{ a.price | currency:'EUR' }}</span>
              </div>
              <p class="meta"><span class="lbl">{{ a.accessoryType ?? a.type }}</span></p>
            </div>
          </article>
        } @empty {
          <p class="muted">No accessories available.</p>
        }
      </div>
    </section>

    <!-- ===== single flowers ===== -->
    <section class="block">
      <div class="section-head">
        <div>
          <p class="eyebrow">Step two</p>
          <h2>Single <em>flowers</em></h2>
        </div>
        <input class="search" type="search" placeholder="Search flowers" aria-label="Search flowers"
               [value]="search()" (input)="search.set($any($event.target).value)">
      </div>

      <div class="grid">
        @for (f of visibleFlowers(); track f.id) {
          <article class="item" [class.selected]="inCart(f.id) > 0">
            <div class="art-wrap" [class.clickable]="f.stock > inCart(f.id)" (click)="addFlower(f)">
              <svg viewBox="-16 -19 32 32" class="mini" aria-hidden="true">
                <g [style.color]="css(f.color)"><use [attr.href]="'#k-' + symbolFor(f)"/></g>
              </svg>

              @if (inCart(f.id) > 0) {
                <span class="tag count corner">{{ inCart(f.id) }} in cart</span>
              }

              <div class="ctrl" (click)="$event.stopPropagation()">
                <button type="button" class="add-round" [disabled]="f.stock <= inCart(f.id)" (click)="addFlower(f)"
                        [attr.aria-label]="'Add ' + f.name + ' to cart'">+</button>
              </div>
            </div>

            <div class="info">
              <div class="title-row">
                <h3>{{ f.name }}</h3>
                <span class="price">{{ f.price | currency:'EUR' }}</span>
              </div>
              <p class="meta">
                <span class="dot" [style.background]="css(f.color)"></span>
                <span class="lbl">{{ f.color }}</span> ·
                <span [class.low]="f.stock <= LOW_STOCK">{{ f.stock }} in stock</span>
              </p>
            </div>
          </article>
        } @empty {
          <p class="muted">No flowers match your search.</p>
        }
      </div>
    </section>

    <div class="finish">
      <p class="muted">All set?</p>
      <a class="btn" routerLink="/checkout">Go to checkout</a>
    </div>
  `,
  styles: [`
    .sprite { position: absolute; width: 0; height: 0; overflow: hidden; }

    /* ===== title ===== */
    .page-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 1.5rem; flex-wrap: wrap; margin-bottom: 2.5rem; }
    .page-head h1 { font-size: clamp(2.2rem, 4vw, 3.2rem); line-height: 1; }
    .page-head h1 em { color: #b8647a; }
    .page-head p { margin: .6rem 0 0; }
    .head-actions { display: flex; gap: .6rem; flex-wrap: wrap; }

    /* ===== sections ===== */
    .block { margin-bottom: 4rem; }
    .section-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 1.5rem; flex-wrap: wrap;
      margin-bottom: 1.8rem; padding-bottom: 1.2rem; border-bottom: 1px solid var(--line); }
    .section-head h2 { margin: 0; font-size: clamp(2rem, 3.6vw, 2.8rem); }
    .section-head .eyebrow { margin-bottom: .4rem; }
    .search { width: min(300px, 100%); }

    /* ===== tiles ===== */
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 2rem 1.4rem; }
    .item { display: flex; flex-direction: column; gap: .8rem; }
    .art-wrap { position: relative; aspect-ratio: 1 / 1.05; border-radius: 30px; overflow: hidden; display: grid; place-items: center;
      background: radial-gradient(circle at 50% 42%, #2f3b2c, #121712 76%); cursor: pointer;
      transition: box-shadow .2s, transform .3s; }
    .item:hover .art-wrap { transform: translateY(-4px); }
    .item.selected .art-wrap { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--brand); }
    .mini { width: 70%; height: auto; filter: saturate(.85) brightness(1.05); transition: transform .35s; }
    .icon { width: 64%; height: auto; transition: transform .35s; }
    .item:hover .mini, .item:hover .icon { transform: scale(1.08) rotate(-3deg); }

    .tag { display: inline-block; font-size: .66rem; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; padding: .22rem .65rem; border-radius: 999px; }
    .tag.count { background: var(--cream); color: var(--ink); }
    .corner { position: absolute; top: .8rem; left: .8rem; margin: 0; }

    .ctrl { position: absolute; right: .8rem; bottom: .8rem; }
    .add-round { width: 2.7rem; height: 2.7rem; border-radius: 50%; border: 0; background: var(--cream); color: var(--ink);
      font-size: 1.5rem; line-height: 1; cursor: pointer; transition: transform .2s, background .2s, color .2s; }
    .add-round:hover:not(:disabled) { transform: scale(1.1); background: var(--brand); color: var(--cream); }
    .add-round:disabled { opacity: .4; cursor: not-allowed; }

    .info { padding: 0 .35rem; }
    .title-row { display: flex; justify-content: space-between; align-items: baseline; gap: .6rem; }
    .info h3 { margin: 0; font-size: 1.3rem; }
    .price { font-size: .92rem; white-space: nowrap; }
    .meta { display: flex; align-items: center; gap: .4rem; margin: .3rem 0 0; font-size: .8rem; color: var(--muted); }
    .meta .low { color: #9a5b00; font-weight: 600; }
    .dot { width: .7rem; height: .7rem; border-radius: 50%; border: 1px solid rgba(0,0,0,.15); display: inline-block; flex: none; }
    .lbl { display: inline-block; text-transform: lowercase; }
    .lbl::first-letter { text-transform: uppercase; }

    .finish { display: flex; flex-direction: column; align-items: center; gap: .6rem; padding: 2rem 0 0; border-top: 1px solid var(--line); }
    .finish p { margin: 0; }
    .finish .btn { padding: .95rem 2.2rem; }

    @media (prefers-reduced-motion: reduce) { .art-wrap, .mini, .icon { animation: none; transition: none; } }
  `]
})
export class ExtrasComponent {
  private readonly api = inject(ApiService);
  private readonly cart = inject(CartService);

  readonly LOW_STOCK = 5;          // "low" highlight from this stock level (same as the builder)

  readonly accessories = signal<Accessory[]>([]);
  readonly flowers = signal<Flower[]>([]);
  readonly error = signal<string | null>(null);
  readonly search = signal('');

  readonly visibleFlowers = computed(() => {
    const term = this.search().trim().toLowerCase();
    return this.flowers().filter(f =>
        !term || f.name.toLowerCase().includes(term) || f.color.toLowerCase().includes(term)
    );
  });

  // shapes used by the flower drawings in the template
  protected readonly angles3 = [0, 120, 240];
  protected readonly angles5 = [0, 72, 144, 216, 288];
  protected readonly angles6 = [0, 60, 120, 180, 240, 300];
  protected readonly angles8 = [0, 45, 90, 135, 180, 225, 270, 315];
  protected readonly angles10 = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];
  protected readonly babyDots = [
    { x: -8, y: -5 }, { x: -3, y: -10 }, { x: 4, y: -9 }, { x: 9, y: -4 },
    { x: 7, y: 3 }, { x: -9, y: 2 }, { x: 0, y: -2 }, { x: -3, y: 6 }, { x: 4, y: 7 }
  ];

  protected readonly css = colorToCss;
  protected readonly accessoryKind = accessoryKind;

  /** Id of the drawing (see <defs> in the template) that belongs to a flower. */
  protected symbolFor(f: Flower): string {
    const kind = flowerKind(f.name);
    return kind === 'generic' ? 'generic' + (f.id % 3) : kind;
  }

  constructor() {
    forkJoin({ accessories: this.api.accessories(), flowers: this.api.flowers() }).subscribe({
      next: ({ accessories, flowers }) => {
        this.accessories.set(accessories.filter(a => a.active !== false));
        this.flowers.set(flowers.filter(f => f.active !== false && f.stock > 0));
      },
      error: err => this.error.set(errorMessage(err))
    });
  }

  inCart(productId: number): number {
    return this.cart.quantityOf(productId);
  }

  addAccessory(a: Accessory): void {
    this.cart.add({ productId: a.id, type: 'ACCESSORY', name: a.name, unitPrice: a.price, quantity: 1 });
  }

  addFlower(f: Flower): void {
    if (f.stock <= this.inCart(f.id)) return;
    this.cart.add({ productId: f.id, type: 'FLOWER', name: f.name, unitPrice: f.price, quantity: 1 });
  }
}
