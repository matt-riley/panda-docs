(() => {
  // Knock over or reset items on the homepage desk
  const shelf = document.querySelector("[data-panda-desk]");
  if (shelf) {
    const items = Array.from(shelf.querySelectorAll("[data-desk-item]"));
    const status = shelf.querySelector("[data-desk-status]");
    const resetBtn = shelf.querySelector("[data-desk-reset]");
    const panda = document.querySelector("[data-panda-hero]");
    const paw = shelf.querySelector("[data-panda-paw]");

    const notes = {
      mug: "Panda swatted the empty coffee mug.",
      plant: "The succulent is on its side, and Panda hasn't broken eye contact.",
      pencil: "Every pen rolled under the desk when Panda knocked over the pen cup.",
    };

    const updateStatus = (lastKey, justKnocked) => {
      const knockedCount = items.filter((el) => el.dataset.knocked === "true").length;
      if (resetBtn) {
        resetBtn.hidden = knockedCount === 0;
      }
      if (!status) return;
      if (knockedCount === 0) {
        status.textContent = "Choose a desk item for Panda to knock over.";
      } else if (knockedCount === items.length) {
        status.textContent = "All three desk items are down, and Panda looks pleased.";
      } else if (justKnocked && notes[lastKey]) {
        status.textContent = notes[lastKey];
      } else {
        status.textContent = "Panda is eyeing the item you just set upright.";
      }
    };

    let swatTimer = null;
    const triggerPaw = (item) => {
      if (!paw) return;
      const shelfRect = shelf.getBoundingClientRect();
      const itemRect = item.getBoundingClientRect();
      const targetX = itemRect.left - shelfRect.left + itemRect.width * 0.5;
      paw.style.setProperty("--paw-x", `${Math.round(targetX)}px`);
      paw.classList.remove("is-swatting");
      // Force reflow so rapid clicks replay cleanly
      void paw.offsetWidth;
      paw.classList.add("is-swatting");
      clearTimeout(swatTimer);
      swatTimer = setTimeout(() => paw.classList.remove("is-swatting"), 420);
    };

    items.forEach((item) => {
      item.addEventListener("click", () => {
        const key = item.dataset.deskItem;
        const wasKnocked = item.dataset.knocked === "true";
        const nextKnocked = !wasKnocked;
        item.dataset.knocked = String(nextKnocked);
        item.setAttribute("aria-pressed", String(nextKnocked));
        if (nextKnocked) {
          triggerPaw(item);
          if (panda) {
            panda.dataset.mood = "mischief";
            clearTimeout(panda._moodTimer);
            panda._moodTimer = setTimeout(() => {
              panda.dataset.mood = "";
            }, 1400);
          }
        }
        updateStatus(key, nextKnocked);
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        items.forEach((item) => {
          item.dataset.knocked = "false";
          item.setAttribute("aria-pressed", "false");
        });
        updateStatus("", false);
      });
    }
  }

  // Boopable nose easter egg on the hero Panda illustration
  const noseBtn = document.querySelector("[data-boop-nose]");
  const boopToast = document.querySelector("[data-boop-toast]");
  if (noseBtn) {
    let boopCount = 0;
    let boopTimer = null;
    const reactions = [
      "Boop!",
      "Tiny tuxedo purr.",
      "Panda blinked slowly at you.",
      "Boop accepted. Treat expected.",
    ];
    noseBtn.addEventListener("click", () => {
      const msg = reactions[boopCount % reactions.length];
      boopCount += 1;
      noseBtn.classList.remove("is-booped");
      void noseBtn.offsetWidth;
      noseBtn.classList.add("is-booped");
      if (boopToast) {
        boopToast.textContent = msg;
        boopToast.classList.add("is-visible");
        clearTimeout(boopTimer);
        boopTimer = setTimeout(() => boopToast.classList.remove("is-visible"), 1800);
      }
    });
  }

  // Copy button on install terminal slip
  const copyBtn = document.querySelector("[data-copy-install]");
  if (copyBtn && !navigator.clipboard) {
    // No Clipboard API (e.g. plain HTTP); the command stays selectable
    copyBtn.hidden = true;
  } else if (copyBtn) {
    const label = copyBtn.textContent;
    let copiedTimer = null;
    copyBtn.addEventListener("click", async () => {
      const text = copyBtn.dataset.copyInstall || "";
      try {
        await navigator.clipboard.writeText(text);
        copyBtn.textContent = "Copied";
        copyBtn.dataset.copied = "true";
        clearTimeout(copiedTimer);
        copiedTimer = setTimeout(() => {
          copyBtn.textContent = label;
          copyBtn.dataset.copied = "false";
        }, 1600);
      } catch {
        // Clipboard permission denied; leave command selectable
      }
    });
  }
})();
