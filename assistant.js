
(() => {
  "use strict";

  if (window.__ROHIT_AI_INITIALIZED__) return;
  window.__ROHIT_AI_INITIALIZED__ = true;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const clean = (value) => (value || "").replace(/\s+/g, " ").trim();

  function getText(selectors) {
    for (const selector of selectors) {
      const element = $(selector);
      if (!element) continue;

      const value = clean(element.innerText || element.textContent);
      if (value && !/^(loading|please wait|fetching data)\.{0,3}$/i.test(value)) {
        return value;
      }
    }
    return "";
  }

  function getProfile() {
    return {
      name: getText(["#profile-name"]) || "Rohit Kumar Jangir",

      about: getText([
        "#about-text",
        "#hero-about",
        ".about-text",
        ".about-content"
      ]),

      skills: getText([
        "#skills-text",
        ".skills-text",
        "#skills"
      ]),

      education: getText([
        "#education-text",
        ".education-text",
        "#education"
      ]),

      email: getText([
        "#contact-email-display",
        "#contact-email",
        ".contact-email"
      ]),

      interests: $$("#garage .chip")
        .map(chip => clean(chip.dataset.t || chip.innerText))
        .filter(Boolean)
    };
  }

  function getProjects() {
    return $$("#public-projects .proj, #public-projects article")
      .map((card, index) => {
        const title = clean(
          $("h2, h3, h4, .proj-title, .project-title", card)?.innerText
        );

        const description = clean(
          $(".proj-desc, .project-description, p", card)?.innerText
        );

        const links = $$("a", card).map(a => ({
          text: clean(a.innerText) || "Open link",
          url: a.href
        }));

        return {
          title: title || `Project ${index + 1}`,
          description: description || clean(card.innerText),
          links
        };
      })
      .filter(project => project.description);
  }

  function getCertificates() {
    return $$("#certificates-list li").map((item, index) => {
      const titleElement = $("h2, h3, h4, strong, b, .cert-title", item);
      const title = clean(titleElement?.innerText);

      const clone = item.cloneNode(true);
      $$("a", clone).forEach(link => link.remove());

      let details = clean(clone.innerText || clone.textContent);

      if (title && details.startsWith(title)) {
        details = details.slice(title.length).trim();
      }

      const dateMatch = details.match(/\b\d{4}-\d{2}-\d{2}\b/);
      const date = dateMatch ? dateMatch[0] : "";

      if (date) {
        details = details.replace(date, "").trim();
      }

      const links = $$("a", item).map(a => ({
        text: clean(a.innerText) || "Open link",
        url: a.href
      }));

      return {
        number: index + 1,
        title: title || `Certificate ${index + 1}`,
        provider: details,
        date,
        links
      };
    }).filter(cert => cert.provider || cert.date || cert.links.length);
  }

  async function waitForPortfolioData() {
    const start = Date.now();

    while (Date.now() - start < 2500) {
      const profile = getProfile();
      const projects = getProjects();
      const certificates = getCertificates();

      if (
        profile.about ||
        profile.skills ||
        profile.interests.length ||
        projects.length ||
        certificates.length
      ) {
        return { profile, projects, certificates };
      }

      await new Promise(resolve => setTimeout(resolve, 100));
    }

    return {
      profile: getProfile(),
      projects: getProjects(),
      certificates: getCertificates()
    };
  }

  function includesAny(text, words) {
    return words.some(word => text.includes(word));
  }

  function formatProjects(projects) {
    if (!projects.length) {
      return "Project details are not available right now.";
    }

    return projects.map((project, index) => {
      const links = project.links.map(link =>
        `${link.text}: ${link.url}`
      ).join("\n");

      return `${index + 1}. ${project.title}\n${project.description}${links ? "\n" + links : ""}`;
    }).join("\n\n");
  }

  function formatCertificates(certificates) {
    if (!certificates.length) {
      return "Certificate details are not available right now.";
    }

    return certificates.map(cert => {
      const details = [
        cert.provider ? `Provider: ${cert.provider}` : "",
        cert.date ? `Date: ${cert.date}` : "",
        ...cert.links.map(link => `${link.text}: ${link.url}`)
      ].filter(Boolean).join("\n");

      return `${cert.number}. ${cert.title}\n${details}`;
    }).join("\n\n");
  }

  function answerQuestion(question, data) {
    const q = clean(question).toLowerCase();
    const { profile, projects, certificates } = data;

    if (/^(hello|hi|hey|hii|namaste|good morning|good evening)[!. ]*$/i.test(q)) {
      return "Hello! Welcome to ROHIT AI. What would you like to know?";
    }

    if (includesAny(q, [
      "what's up", "whats up", "wassup",
      "how are you", "how's it going", "how is it going"
    ])) {
      return "All good! I'm here to help you explore Rohit's portfolio. What would you like to know?";
    }

    if (includesAny(q, [
      "who is rohit",
      "about rohit",
      "tell me about rohit",
      "introduce rohit",
      "who is this portfolio about"
    ])) {
      return profile.about ||
        "Rohit is a BCA student. His detailed introduction is not available right now.";
    }

    if (includesAny(q, [
      "skill", "skills", "technology", "technologies",
      "programming language", "technical knowledge",
      "what can he do"
    ])) {
      return profile.skills ||
        "The skills section is not available right now.";
    }

    if (includesAny(q, [
      "project", "projects", "work", "built", "developed"
    ])) {
      return formatProjects(projects);
    }

    if (includesAny(q, [
      "certificate", "certificates", "certification",
      "certifications", "credential", "course"
    ])) {
      return formatCertificates(certificates);
    }

    if (includesAny(q, [
      "interest", "interests", "interst",
      "hobby", "hobbies", "favorite", "favourite",
      "likes", "passion"
    ])) {
      return profile.interests.length
        ? "Rohit's interests include:\n" + profile.interests.join("\n")
        : "Interests are not available in the portfolio right now.";
    }

    if (includesAny(q, [
      "education", "college", "university",
      "study", "studies", "degree", "qualification"
    ])) {
      return profile.education ||
        "Education details are not available right now.";
    }

    if (includesAny(q, [
      "contact", "email", "reach", "message"
    ])) {
      return profile.email
        ? `You can contact Rohit at:\n${profile.email}`
        : "Please use the Contact section on Rohit's portfolio.";
    }

    if (includesAny(q, [
      "github", "linkedin", "social",
      "links", "link", "profile link"
    ])) {
      return [
        "You can find Rohit here:",
        "GitHub: https://github.com/rohitjangir2004",
        "LinkedIn: https://www.linkedin.com/in/rohit-kumar-jangir-383549395/",
        "Portfolio: https://rohitjangir2004.github.io/my-portfolio/"
      ].join("\n");
    }

    if (includesAny(q, [
      "weather", "temperature", "forecast"
    ])) {
      return "I don't have live weather data connected right now.";
    }

    if (includesAny(q, ["resume", "cv"])) {
      return "You can explore Rohit's education, skills, projects and certificates on this portfolio.";
    }

    if (includesAny(q, [
      "html", "css", "javascript", "node.js",
      "express", "sql", "programming", "coding"
    ])) {
      return "I can help with basic technology and coding topics, but my main purpose is to answer questions about Rohit's portfolio.";
    }

    return "I don't have enough information to answer that accurately. You can ask me about Rohit's introduction, skills, projects, certificates, interests, education, contact details or links.";
  }

  function addMessage(container, message, type = "bot") {
    const bubble = document.createElement("div");
    bubble.className = `ai-message ${type}`;

    const text = document.createElement("div");
    text.style.whiteSpace = "pre-wrap";

    // Convert URLs into safe clickable links.
    const urlPattern = /(https?:\/\/[^\s]+)/g;
    let lastIndex = 0;
    let match;

    while ((match = urlPattern.exec(message)) !== null) {
      text.appendChild(
        document.createTextNode(message.slice(lastIndex, match.index))
      );

      const url = match[0].replace(/[),.]+$/, "");
      const link = document.createElement("a");
      link.href = url;
      link.textContent = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      text.appendChild(link);

      const remainder = match[0].slice(url.length);
      if (remainder) {
        text.appendChild(document.createTextNode(remainder));
      }

      lastIndex = match.index + match[0].length;
    }

    text.appendChild(document.createTextNode(message.slice(lastIndex)));

    bubble.appendChild(text);
    container.appendChild(bubble);
    container.scrollTop = container.scrollHeight;
  }

  function init() {
    if ($("#rohit-ai-launcher")) return;

    const launcher = document.createElement("button");
    launcher.id = "rohit-ai-launcher";
    launcher.type = "button";
    launcher.setAttribute("aria-label", "Open ROHIT AI");
    launcher.innerHTML = "<span>✦</span>";

    const panel = document.createElement("section");
    panel.id = "rohit-ai-panel";
    panel.setAttribute("aria-label", "ROHIT AI assistant");

    panel.innerHTML = `
      <div class="ai-header">
        <div class="ai-avatar">✦</div>
        <div class="ai-header-text">
          <strong>ROHIT AI</strong>
          <small>Portfolio Assistant</small>
        </div>
        <button class="ai-close" type="button" aria-label="Close">×</button>
      </div>

      <div class="ai-messages" id="rohit-ai-messages"></div>

      <div class="ai-suggestions">
        <button type="button">About Rohit</button>
        <button type="button">His skills</button>
        <button type="button">Show projects</button>
      </div>

      <form class="ai-input-area" id="rohit-ai-form">
        <input id="rohit-ai-input" type="text"
          placeholder="Ask me something..." autocomplete="off" required>
        <button type="submit" aria-label="Send">➤</button>
      </form>
    `;

    document.body.append(launcher, panel);

    const messages = $("#rohit-ai-messages");
    const input = $("#rohit-ai-input");
    const form = $("#rohit-ai-form");
    const close = $(".ai-close", panel);
    const suggestions = $$(".ai-suggestions button", panel);

    let opened = false;
    let cachedData = null;
    let dataPromise = null;

    function loadData() {
      if (cachedData) return Promise.resolve(cachedData);

      if (!dataPromise) {
        dataPromise = waitForPortfolioData().then(data => {
          cachedData = data;
          return data;
        });
      }

      return dataPromise;
    }

    function openPanel() {
      panel.classList.add("active");
      panel.style.display = "flex";
      launcher.style.display = "none";

      if (!opened) {
        addMessage(
          messages,
          "Hello! I'm ROHIT AI, the assistant for a BCA Student.\n\nAsk me about Rohit's portfolio, technology, coding or studies."
        );
        opened = true;
      }

      input.focus();
    }

    function closePanel() {
      panel.classList.remove("active");
      panel.style.display = "none";
      launcher.style.display = "flex";
    }

    async function sendQuestion(question) {
      const value = clean(question);
      if (!value) return;

      addMessage(messages, value, "user");
      input.value = "";
      input.disabled = true;

      try {
        const data = await loadData();
        const reply = answerQuestion(value, data);
        addMessage(messages, reply, "bot");
      } catch (error) {
        console.error("ROHIT AI error:", error);
        addMessage(messages, "Sorry, I couldn't read the portfolio information. Please try again.");
      }

      input.disabled = false;
      input.focus();
    }

    launcher.addEventListener("click", openPanel);
    close.addEventListener("click", closePanel);

    form.addEventListener("submit", event => {
      event.preventDefault();
      sendQuestion(input.value);
    });

    suggestions.forEach(button => {
      button.addEventListener("click", () => {
        sendQuestion(button.textContent);
      });
    });

    panel.style.display = "none";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
