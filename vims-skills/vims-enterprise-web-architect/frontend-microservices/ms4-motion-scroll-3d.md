# Microservice 4: Motion, Smooth Scroll & 3D Interactive Engine (`ms4-motion-scroll-3d.md`)

## Registered Motion, Scroll & 3D Skills (`#24–#36` — `freshtechbro/claudedesignskills` & `wondelai/skills`)
1. `GSAP & ScrollTrigger` (`gsap-scrolltrigger`) — Scroll-linked section reveals & stat counters
2. `Framer Motion Curves` (`framer-motion` — `cubic-bezier(0.22, 1, 0.36, 1)`)
3. `Lenis Smooth Scroll` (`darkroomengineering/lenis`) — Buttery inertia smooth scrolling
4. `Locomotive Scroll` (`locomotive-scroll`) — Subtle parallax depth
5. `Three.js / WebGL` (`threejs-webgl`) & `React Three Fiber` (`react-three-fiber`) — Lightweight 60fps interactive 3D particle/wave canvas for Tech/Studio heroes
6. `Spline 3D` (`spline`), `Vanta.js` (`vanta`), `PixiJS` (`pixijs`) — Interactive ambient hero geometry
7. `Lottie` (`lottie`) & `Rive` (`rive`) — Crisp animated vector badges
8. `AOS (Animate On Scroll)` (`aos`) — Subtle accessible fade-up
9. `Anime.js` (`animejs`) & `React Spring` (`react-spring`) — Smooth number & spring micro-physics
10. `Barba.js` (`barbajs`) — Seamless zero-reload 5-page view transitions (`Home`, `About`, `Services`, `Gallery`, `Contact`)
11. `Swiper.js` / `Embla Carousel` / `GLightbox` — Touch-friendly sliders & fullscreen HD photo zoom

## Strict Motion Mutual-Exclusion Profiles (Pick ONLY ONE Profile per Site!)
1. **`cinematic-lenis-gsap`** (*Hotel, Jewellery, Boutique*):
   - Activates `Lenis` smooth scrolling + `GSAP ScrollTrigger` staggered reveals + `Swiper` + `GLightbox` + smooth `Barba`-style page fade. No 3D canvas clutter.
2. **`interactive-3d-aurora`** (*Tech, Startup, Digital Studio*):
   - Activates lightweight 60fps interactive `WebGL/Canvas` ambient constellation hero (`Three.js/Vanta` pattern) + `Lenis` + `GSAP` number counters + `Aceternity` mouse spotlight.
3. **`warm-artisan-spring`** (*Flower Shop, Bakery, Restaurant, Salon*):
   - Activates gentle spring reveal (`cubic-bezier(0.22, 1, 0.36, 1)`) + `Magic UI` smooth pause-on-hover specialty marquee + `Swiper` + `GLightbox`.
4. **`ecommerce-fast-zero-jank`** (*Grocery, Supermarket*):
   - Enforces `ibelick/ui-skills` (`baseline-ui` & `fixing-motion-performance`): snappy `150ms` hover/filter transitions ONLY, NO scroll-hijacking, instant search filtering.
5. **`calm-clinical-fade`** (*Hospital, Clinic, School*):
   - Gentle `180ms` opacity/translateY fade ONLY, zero marquee, zero 3D, full `prefers-reduced-motion` respect.
