for (const button of document.querySelectorAll("[data-copy]")) {
  if (!navigator.clipboard) continue;
  button.hidden = false;
  const status = button.nextElementSibling;
  let reset;
  button.addEventListener("click", async () => {
    const code = button.previousElementSibling;
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = "Copied";
    } catch {
      window.getSelection()?.selectAllChildren(code);
      button.textContent = "Selected";
    }
    status.textContent = button.textContent;
    clearTimeout(reset);
    reset = setTimeout(() => {
      button.textContent = "Copy";
      status.textContent = "";
    }, 1800);
  });
}

const nose = document.querySelector(".nose");
if (nose) {
  nose.hidden = false;
  let count = 0;
  let timer;
  const replies = ["Boop!", "Prrrrr.", "Treat expected.", "Back to the sink."];
  nose.addEventListener("click", () => {
    const note = nose.nextElementSibling;
    note.textContent = replies[count++ % replies.length];
    clearTimeout(timer);
    timer = setTimeout(() => (note.textContent = ""), 1800);
  });
}

const demo = document.querySelector("#demo");
if (demo) {
  const video = demo.querySelector("video");
  const chapters = [...demo.querySelectorAll("[data-time]")];
  const toggle = document.createElement("button");
  toggle.className = "compact";
  video.parentElement.append(toggle);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let compact = false;

  function resize(expand, scroll = true) {
    demo.classList.toggle("playing", expand);
    toggle.textContent = expand ? "Compact view" : "Expand video";
    toggle.setAttribute("aria-expanded", String(expand));
    if (scroll)
      video.scrollIntoView({
        block: "start",
        behavior: motion.matches ? "instant" : "smooth",
      });
  }
  resize(false, false);
  toggle.onclick = () => {
    compact = demo.classList.contains("playing");
    resize(!compact);
  };
  video.addEventListener("play", () => {
    if (!compact && !demo.classList.contains("playing")) resize(true);
  });

  function sync() {
    const current = chapters.findLast(
      (button) => Number(button.dataset.time) <= video.currentTime,
    );
    for (const button of chapters) {
      if (button === current) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    }
  }
  for (const button of chapters) {
    button.hidden = false;
    button.onclick = () => {
      video.currentTime = Number(button.dataset.time);
      video.play().catch(() => {}); // Native controls remain available if playback is blocked.
    };
  }
  video.addEventListener("timeupdate", sync);
  video.addEventListener("seeked", sync);
  sync();
}
