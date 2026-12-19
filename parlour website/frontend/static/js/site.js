(() => {
  const header = document.querySelector(".site-header");
  const menuToggle = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".main-nav");

  const snowCanvas = document.querySelector(".snowfall-canvas");
  if (snowCanvas && !snowCanvas.dataset.animationStarted) {
    const snowContext = snowCanvas.getContext("2d");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (snowContext) {
      snowCanvas.dataset.animationStarted = "true";
      const snowflakes = [];
      let frameId = null;
      let canvasWidth = 0;
      let canvasHeight = 0;
      let lastFrameTime = 0;

      const resizeSnowfall = () => {
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
        canvasWidth = window.innerWidth;
        canvasHeight = window.innerHeight;
        snowCanvas.width = Math.round(canvasWidth * pixelRatio);
        snowCanvas.height = Math.round(canvasHeight * pixelRatio);
        snowContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

        const count = Math.min(76, Math.max(24, Math.round((canvasWidth * canvasHeight) / 19000)));
        snowflakes.length = 0;
        for (let index = 0; index < count; index += 1) {
          const radius = 1.25 + Math.random() * 1.85;
          snowflakes.push({
            x: Math.random() * canvasWidth,
            y: Math.random() * canvasHeight,
            radius,
            speed: 0.55 + Math.random() * 1.35,
            drift: (Math.random() - 0.5) * 0.7,
            phase: Math.random() * Math.PI * 2,
            sparkle: index % 5 === 0,
          });
        }
      };

      const drawSnowfall = (timestamp) => {
        const delta = Math.min(2.4, (timestamp - lastFrameTime || 16.67) / 16.67);
        lastFrameTime = timestamp;
        snowContext.clearRect(0, 0, canvasWidth, canvasHeight);

        snowflakes.forEach((flake) => {
          flake.y += flake.speed * delta;
          flake.x += (flake.drift + Math.sin(timestamp * 0.0007 + flake.phase) * 0.24) * delta;
          if (flake.y > canvasHeight + flake.radius) {
            flake.y = -flake.radius;
            flake.x = Math.random() * canvasWidth;
          }
          if (flake.x < -flake.radius) flake.x = canvasWidth + flake.radius;
          if (flake.x > canvasWidth + flake.radius) flake.x = -flake.radius;

          snowContext.beginPath();
          for (let point = 0; point < 10; point += 1) {
            const angle = -Math.PI / 2 + flake.phase + (point * Math.PI) / 5;
            const pointRadius = point % 2 === 0 ? flake.radius : flake.radius * 0.44;
            const pointX = flake.x + Math.cos(angle) * pointRadius;
            const pointY = flake.y + Math.sin(angle) * pointRadius;
            if (point === 0) snowContext.moveTo(pointX, pointY);
            else snowContext.lineTo(pointX, pointY);
          }
          snowContext.closePath();
          snowContext.fillStyle = "rgba(255, 250, 239, 0.78)";
          snowContext.shadowColor = "rgba(255, 255, 255, 0.72)";
          snowContext.shadowBlur = flake.radius * 3;
          snowContext.fill();

          if (flake.sparkle) {
            const opacity = 0.3 + (Math.sin(timestamp * 0.002 + flake.phase) + 1) * 0.22;
            const sparkleSize = flake.radius * 1.5;
            snowContext.globalAlpha = opacity;
            snowContext.shadowBlur = 5;
            snowContext.beginPath();
            snowContext.moveTo(flake.x - sparkleSize, flake.y);
            snowContext.lineTo(flake.x + sparkleSize, flake.y);
            snowContext.moveTo(flake.x, flake.y - sparkleSize);
            snowContext.lineTo(flake.x, flake.y + sparkleSize);
            snowContext.strokeStyle = "#fffdf6";
            snowContext.lineWidth = 0.7;
            snowContext.stroke();
            snowContext.globalAlpha = 1;
          }
        });
        snowContext.shadowBlur = 0;
        if (!reducedMotion.matches) frameId = window.requestAnimationFrame(drawSnowfall);
      };

      const stopSnowfall = () => {
        if (frameId !== null) window.cancelAnimationFrame(frameId);
        frameId = null;
        snowContext.clearRect(0, 0, canvasWidth, canvasHeight);
      };
      const startSnowfall = () => {
        if (reducedMotion.matches || frameId !== null) return;
        lastFrameTime = 0;
        frameId = window.requestAnimationFrame(drawSnowfall);
      };
      const handleMotionPreference = () => {
        if (reducedMotion.matches) stopSnowfall();
        else startSnowfall();
      };

      resizeSnowfall();
      startSnowfall();
      window.addEventListener("resize", resizeSnowfall, { passive: true });
      if (typeof reducedMotion.addEventListener === "function") {
        reducedMotion.addEventListener("change", handleMotionPreference);
      } else {
        reducedMotion.addListener(handleMotionPreference);
      }
    }
  }

  const updateHeader = () => {
    if (header) header.classList.toggle("scrolled", window.scrollY > 24);
  };
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  if (menuToggle && navigation) {
    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
      navigation.classList.toggle("open", !isOpen);
      header.classList.toggle("menu-open", !isOpen);
    });
    navigation.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
        navigation.classList.remove("open");
        header.classList.remove("menu-open");
      }
    });
  }

  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("visible"));
  }

  const reviewGrid = document.querySelector(".testimonial-grid");
  const reviewPagination = document.querySelector(".review-pagination");
  if (reviewGrid && reviewPagination) {
    reviewPagination.addEventListener("click", async (event) => {
      const link = event.target.closest("a[data-load-more]");
      if (!link || link.getAttribute("aria-disabled") === "true") return;
      event.preventDefault();
      const nextUrl = link.href;
      link.setAttribute("aria-disabled", "true");
      try {
        const response = await fetch(nextUrl);
        if (!response.ok) throw new Error(`Review request failed: ${response.status}`);
        const nextPage = new DOMParser().parseFromString(await response.text(), "text/html");
        const nextCards = nextPage.querySelectorAll(".testimonial-card");
        if (!nextCards.length) throw new Error("The next review page contained no stories.");
        nextCards.forEach((card) => {
          const visibleCard = card.cloneNode(true);
          visibleCard.classList.remove("reveal");
          reviewGrid.append(visibleCard);
        });
        const nextPagination = nextPage.querySelector(".review-pagination");
        reviewPagination.innerHTML = nextPagination ? nextPagination.innerHTML : "";
        if (!nextPagination || !nextPagination.querySelector("[data-load-more]")) {
          reviewPagination.remove();
        }
      } catch (error) {
        console.error(error);
        window.location.assign(nextUrl);
      }
    });
  }

  const chatLauncher = document.querySelector(".chat-launcher");
  const chatPanel = document.querySelector(".chat-panel");
  const chatClose = document.querySelector(".chat-close");
  const chatForm = document.querySelector(".chat-form");
  const chatInput = document.querySelector("#chat-input");
  const chatMessages = document.querySelector(".chat-messages");
  let pendingReplies = 0;
  let typingIndicator;

  const setChatOpen = (open) => {
    chatLauncher.setAttribute("aria-expanded", String(open));
    chatPanel.classList.toggle("open", open);
    chatPanel.setAttribute("aria-hidden", String(!open));
    if (open) chatInput.focus();
  };
  if (chatLauncher && chatPanel && chatInput && chatMessages) {
    chatLauncher.addEventListener("click", () => {
      setChatOpen(chatLauncher.getAttribute("aria-expanded") !== "true");
    });
    chatClose.addEventListener("click", () => setChatOpen(false));

    const addChatMessage = (text, className = "") => {
      const message = document.createElement("p");
      message.className = `chat-bubble ${className}`.trim();
      message.textContent = text;
      chatMessages.append(message);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    };
    const replyTo = (question) => {
      const query = question.toLowerCase();
      if (query.includes("price") || query.includes("cost") || query.includes("₹")) {
        return "Service prices are listed in our menu and can vary by treatment. Browse the services page for current prices.";
      }
      if (query.includes("hour") || query.includes("open") || query.includes("close")) {
        return "We're open Monday to Saturday from 6:00 AM to 11:00 PM, and Sunday from 6:00 AM to 1:00 PM. Festival hours may vary, so please call ahead.";
      }
      if (query.includes("book") || query.includes("appointment") || query.includes("slot")) {
        return "You can request a visit using our booking form. Select a service and available time, then we'll follow up to confirm.";
      }
      if (query.includes("service") || query.includes("hair") || query.includes("facial") || query.includes("bridal")) {
        return "We offer hair, skin care, bridal and beauty treatments. Visit the services menu to explore the full list and prices.";
      }
      if (query.includes("address") || query.includes("location") || query.includes("where")) {
        return "You'll find Celebrity Salon in Anantapur, Andhra Pradesh 515641. Call us on 7337254526 if you need help finding us.";
      }
      if (query.includes("contact") || query.includes("email") || query.includes("phone")) {
        return "Call or WhatsApp us on 7337254526, or email naidupavan663@gmail.com. You can also send us a message through the contact page.";
      }
      return "Thanks for asking! I can help with services, prices and booking. For anything else, leave the team a note on our contact page.";
    };

    const sendQuestion = (question) => {
      const value = question.trim();
      if (!value) return;
      addChatMessage(value, "user");
      pendingReplies += 1;
      if (!typingIndicator) {
        typingIndicator = document.createElement("p");
        typingIndicator.className = "chat-bubble chat-typing";
        typingIndicator.setAttribute("aria-label", "The studio is typing");
        typingIndicator.innerHTML = 'Typing <span aria-hidden="true"><i></i><i></i><i></i></span>';
        chatMessages.append(typingIndicator);
      }
      chatMessages.scrollTop = chatMessages.scrollHeight;
      window.setTimeout(() => {
        pendingReplies -= 1;
        if (typingIndicator) {
          typingIndicator.remove();
          typingIndicator = null;
        }
        addChatMessage(replyTo(value));
        if (pendingReplies > 0) {
          sendTypingIndicator();
        }
      }, 1000);
    };
    chatForm.addEventListener("submit", (event) => {
      event.preventDefault();
      sendQuestion(chatInput.value);
      chatInput.value = "";
      chatInput.focus();
    });
    document.querySelectorAll("[data-chat-question]").forEach((button) => {
      button.addEventListener("click", () => sendQuestion(button.dataset.chatQuestion));
    });
  }

  function sendTypingIndicator() {
    const messages = document.querySelector(".chat-messages");
    if (!messages || document.querySelector(".chat-typing")) return;
    const indicator = document.createElement("p");
    indicator.className = "chat-bubble chat-typing";
    indicator.setAttribute("aria-label", "The studio is typing");
    indicator.innerHTML = 'Typing <span aria-hidden="true"><i></i><i></i><i></i></span>';
    messages.append(indicator);
    messages.scrollTop = messages.scrollHeight;
    typingIndicator = indicator;
  }

  const bookingDate = document.querySelector("#id_booking_date");
  const bookingTime = document.querySelector("#id_booking_time");
  const bookingForm = bookingDate && bookingDate.closest("form");
  if (bookingDate && bookingTime && bookingForm) {
    const availabilityUrl = bookingForm.dataset.slotAvailabilityUrl;
    const fullSlotMessage = "Sorry! This slot is fully booked. We have reached the maximum capacity of 20 bookings. Please select another available time slot.";
    let availabilityRequest = 0;
    let lastFullSlotAlert = "";
    const showFullSlotMessage = () => {
      const alertKey = bookingDate.value;
      if (alertKey === lastFullSlotAlert) return;
      lastFullSlotAlert = alertKey;
      window.alert(fullSlotMessage);
    };

    const refreshSlotAvailability = async () => {
      if (!bookingDate.value || !availabilityUrl) return;
      const requestNumber = ++availabilityRequest;
      const url = new URL(availabilityUrl, window.location.href);
      url.searchParams.set("date", bookingDate.value);
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Slot availability request failed: ${response.status}`);
        const result = await response.json();
        if (requestNumber !== availabilityRequest) return;

        const slots = new Map(result.slots.map((slot) => [slot.value, slot]));
        const isSunday = new Date(`${bookingDate.value}T00:00:00`).getDay() === 0;
        const hasFullSlot = Array.from(slots.values()).some((slot) => !slot.available);
        Array.from(bookingTime.options).forEach((option) => {
          if (!option.value) return;
          if (!option.dataset.baseLabel) {
            option.dataset.baseLabel = option.textContent.replace(/ — FULL$/, "");
          }
          const slot = slots.get(option.value);
          const isFull = Boolean(slot && !slot.available);
          option.dataset.full = String(isFull);
          option.disabled = Boolean(isFull || (isSunday && option.value >= "13:00"));
          option.textContent = `${option.dataset.baseLabel}${isFull ? " — FULL" : ""}`;
        });

        const selectedOption = bookingTime.selectedOptions[0];
        if (selectedOption && selectedOption.dataset.full === "true") {
          bookingTime.value = "";
          showFullSlotMessage();
        } else if (selectedOption && selectedOption.disabled) {
          bookingTime.value = "";
        }
        if (hasFullSlot) showFullSlotMessage();
      } catch (error) {
        console.error(error);
      }
    };

    const selectedDateChanged = () => {
      const selectedDate = bookingDate.value;
      const isSunday = selectedDate
        && new Date(`${selectedDate}T00:00:00`).getDay() === 0;
      Array.from(bookingTime.options).forEach((option) => {
        if (!option.value) return;
        if (option.dataset.baseLabel) {
          option.textContent = option.dataset.baseLabel;
          option.dataset.full = "false";
        }
        option.disabled = Boolean(isSunday && option.value >= "13:00");
      });
      if (bookingTime.selectedOptions[0] && bookingTime.selectedOptions[0].disabled) {
        bookingTime.value = "";
      }
      refreshSlotAvailability();
    };
    bookingDate.addEventListener("change", selectedDateChanged);
    selectedDateChanged();
    window.setInterval(refreshSlotAvailability, 20000);
    window.addEventListener("focus", refreshSlotAvailability);

    const fullSlotError = Array.from(bookingForm.querySelectorAll(".field-error"))
      .find((error) => error.textContent.toLowerCase().includes("slot is fully booked"));
    if (fullSlotError) showFullSlotMessage();
  }

  const notificationWrap = document.querySelector(".notification-wrap");
  if (notificationWrap) {
    const notificationButton = notificationWrap.querySelector("[data-notification-toggle]");
    const notificationDropdown = notificationWrap.querySelector("[data-notification-dropdown]");
    const notificationCount = notificationWrap.querySelector("[data-notification-count]");
    const notificationItems = notificationWrap.querySelector("[data-notification-items]");
    const notificationUrl = notificationWrap.dataset.notificationUrl;

    notificationButton.addEventListener("click", () => {
      const isExpanded = notificationButton.getAttribute("aria-expanded") === "true";
      notificationButton.setAttribute("aria-expanded", String(!isExpanded));
      notificationDropdown.hidden = isExpanded;
    });

    const refreshNotifications = async () => {
      try {
        const response = await fetch(notificationUrl, {
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error(`Notification request failed: ${response.status}`);
        const data = await response.json();
        notificationCount.textContent = String(data.count);
        notificationCount.hidden = data.count === 0;
        notificationItems.replaceChildren();
        if (!data.notifications.length) {
          const empty = document.createElement("p");
          empty.className = "notification-empty";
          empty.textContent = "No pending appointment requests.";
          notificationItems.append(empty);
          return;
        }
        data.notifications.forEach((notification) => {
          const link = document.createElement("a");
          link.className = "notification-item";
          link.href = notification.url;
          const name = document.createElement("strong");
          name.textContent = notification.customer;
          const details = document.createElement("span");
          details.textContent = `${notification.service} · ${notification.date} · ${notification.time}`;
          const status = document.createElement("small");
          status.textContent = notification.status;
          const viewDetails = document.createElement("small");
          viewDetails.className = "notification-view-details";
          viewDetails.textContent = "View Details →";
          link.append(name, details, status, viewDetails);
          notificationItems.append(link);
        });
      } catch (error) {
        console.error(error);
      }
    };

    refreshNotifications();
    window.setInterval(refreshNotifications, 15000);
  }

  document.querySelectorAll("[data-confirm-submit]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      if (!window.confirm(form.dataset.confirmSubmit)) event.preventDefault();
    });
  });

  document.querySelectorAll("[data-password-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const password = button.closest(".account-card").querySelector('input[type="password"], input[type="text"][data-password]');
      if (!password) return;
      const showPassword = password.type === "password";
      password.type = showPassword ? "text" : "password";
      password.dataset.password = showPassword ? "visible" : "";
      button.textContent = showPassword ? "Hide password" : "Show password";
      button.setAttribute("aria-pressed", String(showPassword));
    });
  });

  const dashboardDateFilter = document.querySelector("[data-date-filter]");
  const customDateField = document.querySelector(".custom-date-field");
  if (dashboardDateFilter && customDateField) {
    const updateCustomDateVisibility = () => {
      customDateField.hidden = dashboardDateFilter.value !== "custom";
    };
    dashboardDateFilter.addEventListener("change", updateCustomDateVisibility);
    updateCustomDateVisibility();
  }

  const lightbox = document.querySelector(".lightbox");
  if (lightbox) {
    const image = lightbox.querySelector("img");
    const caption = lightbox.querySelector("p");
    document.querySelectorAll("[data-lightbox]").forEach((item) => {
      item.addEventListener("click", () => {
        image.src = item.dataset.lightbox;
        image.alt = item.dataset.caption;
        caption.textContent = item.dataset.caption;
        lightbox.showModal();
      });
    });
    lightbox.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) lightbox.close();
    });
  }
})();
