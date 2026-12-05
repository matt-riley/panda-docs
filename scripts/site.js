(() => {
  // Interactive knocked-over desk shelf on the home page
  const shelf = document.querySelector("[data-panda-desk]");
  if (shelf) {
    const items = Array.from(shelf.querySelectorAll("[data-desk-item]"));
    const status = shelf.querySelector("[data-desk-status]");
    const resetBtn = shelf.querySelector("[data-desk-reset]");
    const panda = document.querySelector("[data-panda-hero]");
    const paw = shelf.querySelector("[data-panda-paw]");

    const notes = {
      mug: "Panda swatted the coffee mug. Good thing it was empty.",
      plant: "The succulent is horizontal now. Panda maintains eye contact.",
      pencil: "Pen cup knocked over. Every pen rolled under the desk.",
    };

    const updateStatus = (lastKey, justKnocked) => {
      const knockedCount = items.filter((el) => el.dataset.knocked === "true").length;
      if (resetBtn) {
        resetBtn.hidden = knockedCount === 0;
      }
      if (!status) return;
      if (knockedCount === 0) {
        status.textContent = "Click an object on the desk shelf to see what Panda does.";
      } else if (knockedCount === items.length) {
        status.textContent = "All three desk items knocked over. Panda looks deeply satisfied.";
      } else if (justKnocked && notes[lastKey]) {
        status.textContent = notes[lastKey];
      } else {
        status.textContent = "Put it back upright. Panda is already eyeing it again.";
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
  if (copyBtn && navigator.clipboard) {
    copyBtn.addEventListener("click", async () => {
      const text = copyBtn.dataset.copyInstall || "";
      try {
        await navigator.clipboard.writeText(text);
        const orig = copyBtn.textContent;
        copyBtn.textContent = "Copied";
        copyBtn.dataset.copied = "true";
        setTimeout(() => {
          copyBtn.textContent = orig;
          copyBtn.dataset.copied = "false";
        }, 1600);
      } catch {
        // Clipboard permission denied; leave command selectable
      }
    });
  }
})();
