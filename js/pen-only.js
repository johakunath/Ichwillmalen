/* The drawing surface of the pen activities (Straßenmaler, Waschanlage,
   Sternbilder-Buch, Dino-Ausgrabung): only the pen draws there. A finger can tap things
   (`tap` says whether it hit one) and otherwise sees a small pen where it
   touched. A mouse counts as a pen, to try things on a computer.
   Points are given in the picture's own size (`width` x `height`), with the
   pressure of the pen from 0 to 1 (a mouse always presses 0.5). */
(function () {
  function hint(e) {
    document.querySelector(".pen-hint")?.remove();
    const pen = document.createElement("span");
    pen.className = "pen-hint";
    pen.innerHTML = Icons("stylus");
    pen.style.left = e.clientX + "px";
    pen.style.top = e.clientY + "px";
    pen.addEventListener("animationend", (end) => {
      if (end.target === pen) pen.remove();
    });
    document.body.append(pen);
  }
  window.PenArea = function (
    area,
    { width, height, start, move, end, tap, hover },
  ) {
    let id = null;
    const point = (e) => {
      const r = area.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * width,
        y: ((e.clientY - r.top) / r.height) * height,
        pressure: e.pressure,
      };
    };
    area.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      if (e.pointerType === "touch") {
        if (!Studio.stray(e) && !tap?.(point(e))) hint(e);
        return;
      }
      if (id !== null || start(point(e)) === false) return;
      id = e.pointerId;
      area.setPointerCapture(id);
      e.preventDefault();
    });
    area.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      hover?.(point(e));
      if (e.pointerId !== id) return;
      const events = e.getCoalescedEvents?.();
      for (const one of events?.length ? events : [e]) {
        // `move` may finish the stroke before the pen is lifted.
        if (move(point(one)) === false) {
          stop(e);
          return;
        }
      }
      e.preventDefault();
    });
    function stop(e) {
      if (e.pointerId !== id) return;
      id = null;
      end();
    }
    area.addEventListener("pointerup", stop);
    area.addEventListener("pointercancel", stop);
    area.addEventListener("lostpointercapture", stop);
    // A finger may press a button while the pen still draws. The stroke ends
    // there, before the button changes what is on the screen.
    document.addEventListener(
      "click",
      (e) => {
        if (id === null || area.contains(e.target)) return;
        id = null;
        end();
      },
      true,
    );
    area.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "touch" && id === null) hover?.(null);
    });
    area.addEventListener("contextmenu", (e) => e.preventDefault());
  };
  // Little drops or crumbs that fly off and fall, on a canvas of their own.
  window.Splash = function (canvas) {
    const ctx = canvas.getContext("2d"),
      random = (a, b) => a + Math.random() * (b - a);
    let drops = [],
      frame = 0;
    function fly() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drops = drops.filter((d) => {
        d.vy += 0.75;
        d.x += d.vx;
        d.y += d.vy;
        d.life++;
        ctx.globalAlpha = Math.max(0, 1 - d.life / 34);
        ctx.fillStyle = d.colour;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
        return d.life < 34 && d.y < canvas.height;
      });
      ctx.globalAlpha = 1;
      frame = drops.length ? requestAnimationFrame(fly) : 0;
    }
    return function fling(x, y, colour, count, wild, r = 5) {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      for (let i = 0; i < count && drops.length < 160; i++)
        drops.push({
          x: x + random(-40, 40),
          y: y + random(-14, 14),
          vx: random(-wild, wild),
          vy: random(-wild, wild * 0.4),
          r: random(r * 0.5, r * 1.3),
          colour,
          life: 0,
        });
      if (!frame) frame = requestAnimationFrame(fly);
    };
  };
  // Start a CSS animation again, also while it is still running.
  window.replay = function (element, name) {
    element.classList.remove(name);
    void element.offsetWidth;
    element.classList.add(name);
  };
})();
