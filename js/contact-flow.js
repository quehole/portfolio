(() => {
  const form = document.getElementById("contact-form");
  if (!form?.classList.contains("simple-contact-form")) return;

  const steps = [...form.querySelectorAll("[data-step]")];
  const progress = document.getElementById("enquiry-progress");
  const fill = document.getElementById("enquiry-progress-fill");
  const stepLabel = document.getElementById("enquiry-step-label");
  const percentLabel = document.getElementById("enquiry-progress-percent");
  const back = form.querySelector("[data-back]");
  const typeButtons = steps[0].querySelectorAll(".enquiry-option");
  const sizeButtons = steps[1].querySelectorAll(".enquiry-option");
  const email = document.getElementById("enquiry-email");
  const details = document.getElementById("enquiry-details");
  const status = document.getElementById("contact-form-status");
  const review = document.getElementById("enquiry-review");
  const answers = { type: "", size: "", details: "", email: "" };
  let current = 0;

  const showStep = (index) => {
    current = Math.max(0, Math.min(4, index));
    steps.forEach((step, i) => { step.hidden = i !== current; });
    const progressStep = Math.min(current + 1, 4);
    const percent = current === 4 ? 100 : Math.round((progressStep / 4) * 100);
    progress.setAttribute("aria-valuenow", String(progressStep));
    fill.style.width = percent + "%";
    stepLabel.textContent = current === 4 ? "REVIEW YOUR ANSWERS" : "QUESTION 0" + progressStep + " OF 04";
    percentLabel.textContent = percent + "%";
    back.hidden = current === 0;
    if (current === 4) renderReview();
    const heading = steps[current].querySelector("h3");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
  };

  const renderReview = () => {
    review.replaceChildren();
    [["WHAT YOU NEED", answers.type], ["PROJECT SIZE", answers.size], ["DETAILS", answers.details || "Not provided"], ["YOUR EMAIL", answers.email]].forEach(([label, value]) => {
      const line = document.createElement("p");
      const strong = document.createElement("strong");
      strong.textContent = label + ": ";
      line.append(strong, document.createTextNode(value));
      review.append(line);
    });
  };

  const selectAnswer = (buttons, key, next) => {
    buttons.forEach(button => button.addEventListener("click", () => {
      answers[key] = button.dataset.value;
      buttons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
      showStep(next);
    }));
  };
  selectAnswer(typeButtons, "type", 1);
  selectAnswer(sizeButtons, "size", 2);

  form.querySelectorAll("[data-next]").forEach(button => button.addEventListener("click", () => {
    if (current === 2) answers.details = details.value.trim();
    if (current === 3) {
      answers.email = email.value.trim();
      if (!email.checkValidity()) {
        email.setAttribute("aria-invalid", "true");
        email.reportValidity();
        status.textContent = "Enter a valid email address to continue.";
        email.focus();
        return;
      }
      email.removeAttribute("aria-invalid");
      status.textContent = "";
    }
    showStep(current + 1);
  }));

  back.addEventListener("click", () => showStep(current - 1));
  email.addEventListener("input", () => {
    email.removeAttribute("aria-invalid");
    if (status) status.textContent = "";
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    answers.details = details.value.trim();
    answers.email = email.value.trim();
    if (!answers.type || !answers.size || !email.checkValidity()) {
      showStep(!answers.type ? 0 : !answers.size ? 1 : 3);
      return;
    }
    const subject = "Project enquiry: " + answers.type;
    const body = [
      "Project type: " + answers.type,
      "Project size: " + answers.size,
      "Reply to: " + answers.email,
      "",
      "Project details:",
      answers.details || "No additional details provided."
    ].join("\n");
    window.location.href = "mailto:quehole13@gmail.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  });

  showStep(0);
})();