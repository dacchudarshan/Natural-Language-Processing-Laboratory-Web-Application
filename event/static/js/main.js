/* ==========================================================================
   Natural Language Processing Laboratory JS Controller
   Tab Navigation, AJAX/Fetch APIs, Chart.js, DataTables, and Print/Export
   ========================================================================== */

document.addEventListener("DOMContentLoaded", function () {
    // ----------------------------------------------------------------------
    // 1. Initial State and Globals
    // ----------------------------------------------------------------------
    // Enforce light theme for consistent UI styling
    document.documentElement.setAttribute("data-theme", "light");
    
    // Store chart instances globally to destroy them before re-creating
    window.charts = {
        prepFreq: null,
        prepDist: null,
        posDist: null
    };

    // Store DataTable instances globally
    window.dataTables = {
        morphGen: null,
        stemCompare: null
    };

    // System Stats
    let totalRunsCount = 0;
    let avgLatencyMs = 0;

    // Load initial data
    updateClock();
    setInterval(updateClock, 1000);
    fetchHistory();
    fetchLogs();

    // ----------------------------------------------------------------------
    // 2. Navigation & Sidebar
    // ----------------------------------------------------------------------
    const sidebar = document.querySelector(".sidebar-wrapper");
    const mobileToggle = document.querySelector(".sidebar-mobile-toggle");
    const mobileClose = document.querySelector(".sidebar-mobile-close");
    const navLinks = document.querySelectorAll(".sidebar-nav .nav-link");
    const pageTitle = document.getElementById("pageTitle");

    // Tab Switching Function
    function switchTab(targetTabId) {
        // Find corresponding sidebar nav link
        const targetLink = document.querySelector(`.sidebar-nav .nav-link[data-tab="${targetTabId}"]`);
        
        // Remove active state from all nav links and panels
        navLinks.forEach(link => link.classList.remove("active"));
        document.querySelectorAll(".tab-content-panel").forEach(panel => {
            panel.classList.remove("active");
        });

        // Add active state to target link and panel
        if (targetLink) {
            targetLink.classList.add("active");
            pageTitle.innerHTML = targetLink.querySelector("span").innerText;
        }

        const targetPanel = document.getElementById(targetTabId);
        if (targetPanel) {
            targetPanel.classList.add("active");
            // Trigger layout recalculations for DataTables/Charts inside panels
            if (targetTabId === "tab-morph-gen" && window.dataTables.morphGen) {
                window.dataTables.morphGen.columns.adjust().draw();
            }
            if (targetTabId === "tab-stemming" && window.dataTables.stemCompare) {
                window.dataTables.stemCompare.columns.adjust().draw();
            }
        }

        // Close sidebar on mobile after clicking
        sidebar.classList.remove("show");
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Nav Links Click Listeners
    navLinks.forEach(link => {
        link.addEventListener("click", function (e) {
            e.preventDefault();
            const targetTab = this.getAttribute("data-tab");
            switchTab(targetTab);
        });
    });

    // Brand click returns home
    const brandHome = document.getElementById("brandHome");
    if (brandHome) {
        brandHome.addEventListener("click", () => switchTab("tab-dashboard"));
        brandHome.addEventListener("keypress", function (e) {
            if (e.key === "Enter" || e.key === " ") {
                switchTab("tab-dashboard");
            }
        });
    }

    // Experiment Cards Dashboard Click Linkers
    document.querySelectorAll(".experiment-card").forEach(card => {
        card.addEventListener("click", function () {
            const target = this.getAttribute("data-target");
            switchTab(target);
        });
    });

    // Mobile Navigation Controls
    mobileToggle.addEventListener("click", () => sidebar.classList.add("show"));
    mobileClose.addEventListener("click", () => sidebar.classList.remove("show"));

    // Dark mode and theme toggle removed; UI uses light theme.

    // ----------------------------------------------------------------------
    // 4. Utility / Helper Functions
    // ----------------------------------------------------------------------
    function updateClock() {
        const now = new Date();
        let hours = now.getHours().toString().padStart(2, '0');
        let minutes = now.getMinutes().toString().padStart(2, '0');
        let seconds = now.getSeconds().toString().padStart(2, '0');
        document.getElementById("serverTime").innerHTML = `<i class="far fa-clock me-1"></i> ${hours}:${minutes}:${seconds}`;
    }

    // Custom Toast Notification
    window.showToast = function(title, message, type = "success") {
        const toastContainer = document.getElementById("toastContainer");
        let iconClass = "fa-check-circle text-success";
        if (type === "error") iconClass = "fa-times-circle text-danger";
        else if (type === "warning") iconClass = "fa-exclamation-circle text-warning";
        else if (type === "info") iconClass = "fa-info-circle text-info";

        const toastHtml = `
            <div class="toast toast-glass" role="alert" aria-live="assertive" aria-atomic="true" data-bs-delay="4000">
                <div class="toast-header bg-transparent border-0 text-white d-flex align-items-center">
                    <i class="fas ${iconClass} me-2 fs-5"></i>
                    <strong class="me-auto">${title}</strong>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
                <div class="toast-body small border-top border-light-subtle">
                    ${message}
                </div>
            </div>
        `;
        
        // Insert HTML and trigger show
        toastContainer.insertAdjacentHTML("beforeend", toastHtml);
        const toastEl = toastContainer.lastElementChild;
        const toast = new bootstrap.Toast(toastEl);
        toast.show();

        // Clear DOM after hidden
        toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
    };

    // Copy Text Helper
    window.copyText = function(elementId) {
        const container = document.getElementById(elementId);
        if (!container) return;
        
        // Extract text depending on input/div structure
        let textToCopy = "";
        if (container.classList.contains("pos-badges-container")) {
            // copy formatted text for POS tags
            const badges = container.querySelectorAll(".pos-word-badge");
            let arr = [];
            badges.forEach(b => {
                const w = b.querySelector(".word").innerText;
                const t = b.querySelector(".tag").innerText;
                arr.push(`${w}/${t}`);
            });
            textToCopy = arr.join(" ");
        } else {
            textToCopy = container.innerText || container.value;
        }

        navigator.clipboard.writeText(textToCopy)
            .then(() => showToast("Copied to Clipboard", "Result copied to clipboard successfully.", "info"))
            .catch(() => showToast("Copy Failed", "Could not copy output.", "error"));
    };

    // Print Specific Card/Container
    window.printCard = function(cardId, title) {
        const originalContent = document.body.innerHTML;
        const printContent = document.getElementById(cardId).innerHTML;
        
        // Create dynamic printable window structure
        const printWindow = window.open('', '', 'height=600,width=800');
        printWindow.document.write('<html><head><title>Print Result - ' + title + '</title>');
        printWindow.document.write('<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">');
        printWindow.document.write('<link href="https://fonts.googleapis.com/css2?family=Outfit&family=Fira+Code&display=swap" rel="stylesheet">');
        printWindow.document.write('<style>');
        printWindow.document.write('body { font-family: "Outfit", sans-serif; padding: 30px; background-color: #fff; color: #333; }');
        printWindow.document.write('.badge { border: 1px solid #ccc; font-weight: normal; margin-right: 4px; }');
        printWindow.document.write('.badge-noun { background-color: #dbeafe; color: #1e40af; }');
        printWindow.document.write('.badge-verb { background-color: #d1fae5; color: #065f46; }');
        printWindow.document.write('.badge-adjective { background-color: #fef3c7; color: #92400e; }');
        printWindow.document.write('.badge-adverb { background-color: #f3e8ff; color: #6b21a8; }');
        printWindow.document.write('.token-container { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px; border: 1px solid #ddd; background-color: #f9f9f9; border-radius: 8px; }');
        printWindow.document.write('.nlp-token { padding: 3px 6px; font-family: "Fira Code", monospace; border: 1px solid #ccc; background-color: #fff; border-radius: 4px; font-size: 0.8rem; }');
        printWindow.document.write('.table { border-collapse: collapse; width: 100%; margin-top: 15px; }');
        printWindow.document.write('.table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: left; }');
        printWindow.document.write('.table th { background-color: #f2f2f2; }');
        printWindow.document.write('.tree-list { list-style: none; padding-left: 15px; }');
        printWindow.document.write('.tree-branch { position: relative; margin-top: 4px; padding-left: 15px; border-left: 1px dashed #bbb; }');
        printWindow.document.write('.tree-node-label { font-weight: bold; background-color: #f0f0f0; padding: 2px 6px; border-radius: 4px; }');
        printWindow.document.write('.tree-leaf-label { font-family: "Fira Code", monospace; padding: 1px 4px; border: 1px solid #ddd; border-radius: 4px; }');
        printWindow.document.write('</style></head><body>');
        printWindow.document.write('<h3>NLP Lab Report: ' + title + '</h3>');
        printWindow.document.write('<p class="text-muted small">Generated on ' + new Date().toLocaleString() + '</p><hr>');
        printWindow.document.write(printContent);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        
        // Wait for styles to load, then trigger print
        setTimeout(() => {
            printWindow.focus();
            printWindow.print();
            printWindow.close();
        }, 500);
    };

    // Generic Fetch POST Utility
    async function apiPost(url, payload) {
        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.message || "API request failed");
        }
        return await response.json();
    }

    // Toggle button state during fetch
    function setLoading(buttonId, isLoading) {
        const btn = document.getElementById(buttonId);
        if (!btn) return;
        
        const spinner = btn.querySelector(".spinner-border");
        const icon = btn.querySelector("i");
        const btnText = btn.querySelector(".btn-text");

        if (isLoading) {
            btn.setAttribute("disabled", "true");
            if (spinner) spinner.classList.remove("d-none");
            if (icon) icon.classList.add("d-none");
        } else {
            btn.removeAttribute("disabled");
            if (spinner) spinner.classList.add("d-none");
            if (icon) icon.classList.remove("d-none");
        }
    }

    // Clear element helper
    window.clearInput = function(inputId, outputCardId) {
        document.getElementById(inputId).value = "";
        const outCard = document.getElementById(outputCardId);
        if (outCard) {
            outCard.querySelector(".output-placeholder").classList.remove("d-none");
            outCard.querySelector(".output-content-box").classList.add("d-none");
        }
        // Also clear any checkboxes within the same input card/form (preprocessing filters)
        try {
            const inputEl = document.getElementById(inputId);
            if (inputEl) {
                // Prefer the closest card/container, fallback to document
                const container = inputEl.closest('.glass-card') || inputEl.closest('.card') || document;
                const boxes = container.querySelectorAll('input[type="checkbox"]');
                boxes.forEach(cb => {
                    cb.checked = false;
                    cb.dispatchEvent(new Event('change'));
                });
            }
        } catch (e) {
            // silent fail — clearing checkboxes is best-effort
        }
    };

    // ----------------------------------------------------------------------
    // 5. Database History & logs operations
    // ----------------------------------------------------------------------
    async function fetchHistory(query = "") {
        try {
            const url = query ? `/api/history?q=${encodeURIComponent(query)}` : '/api/history';
            const res = await fetch(url);
            const data = await res.json();
            if (data.status === "success") {
                renderHistoryList(data.history);
                
                // Update metrics count
                totalRunsCount = data.history.length;
                document.getElementById("statTotalRuns").innerText = totalRunsCount;
                document.getElementById("statDbSize").innerText = data.history.length;
                
                // Calculate average execution time
                if (data.history.length > 0) {
                    let totalTime = data.history.reduce((sum, item) => sum + item.execution_time_ms, 0);
                    avgLatencyMs = Math.round(totalTime / data.history.length);
                    document.getElementById("statAvgTime").innerText = `${avgLatencyMs} ms`;
                } else {
                    document.getElementById("statAvgTime").innerText = `0 ms`;
                }
            }
        } catch (e) {
            console.error("Failed to load history:", e);
        }
    }

    async function fetchLogs() {
        try {
            const res = await fetch('/api/system-logs');
            const data = await res.json();
            if (data.status === "success") {
                const logsConsole = document.getElementById("logsConsole");
                logsConsole.innerHTML = "";
                
                // Populate session log metric
                document.getElementById("statSessionLogs").innerText = data.logs.length;
                
                data.logs.forEach(line => {
                    let colorClass = "text-muted";
                    if (line.includes("SUCCESS:")) colorClass = "text-success";
                    else if (line.includes("ERROR:")) colorClass = "text-danger";
                    else if (line.includes("WARNING:")) colorClass = "text-warning";
                    else if (line.includes("INFO:")) colorClass = "text-info";
                    
                    const lineEl = document.createElement("div");
                    lineEl.className = `log-line ${colorClass}`;
                    lineEl.innerText = line;
                    logsConsole.appendChild(lineEl);
                });
                
                // scroll to bottom
                logsConsole.scrollTop = logsConsole.scrollHeight;
            }
        } catch (e) {
            console.error("Failed to load system logs:", e);
        }
    }

    // Render Database History list in sidebar/dashboard card
    function renderHistoryList(items) {
        const container = document.getElementById("historyListContainer");
        container.innerHTML = "";
        
        if (items.length === 0) {
            container.innerHTML = `<p class="text-center text-muted my-5">No laboratory history logs found. Run a new experiment!</p>`;
            return;
        }

        items.forEach(item => {
            const itemEl = document.createElement("div");
            itemEl.className = "history-item";
            
            // Pick icon depending on experiment type
            let iconClass = "fa-flask text-primary";
            if (item.experiment_type === "preprocessing") iconClass = "fa-sliders-h text-info";
            else if (item.experiment_type === "morph_analysis") iconClass = "fa-crop-alt text-primary";
            else if (item.experiment_type === "morph_generation") iconClass = "fa-cog text-success";
            else if (item.experiment_type === "stemming") iconClass = "fa-project-diagram text-warning";
            else if (item.experiment_type === "pos_tagging") iconClass = "fa-tags text-danger";
            else if (item.experiment_type === "chunking") iconClass = "fa-tree text-purple";
            else if (item.experiment_type === "all_experiments") iconClass = "fa-brain-circuit text-success";

            // Format date string
            let dateStr = item.timestamp;
            try {
                // SQLite timestamps are usually UTC
                const date = new Date(item.timestamp.replace(" ", "T") + "Z");
                dateStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + " - " + date.toLocaleDateString();
            } catch (e) {}

            itemEl.innerHTML = `
                <div class="history-icon"><i class="fas ${iconClass}"></i></div>
                <div class="history-content">
                    <p class="history-text">${item.input_text || "All Experiments Run"}</p>
                    <div class="history-meta">
                        <span class="text-uppercase font-monospace">${item.experiment_type.replace('_', ' ')}</span>
                        <span><i class="far fa-clock"></i> ${dateStr}</span>
                        <span><i class="fas fa-stopwatch"></i> ${Math.round(item.execution_time_ms)}ms</span>
                    </div>
                </div>
                <button class="history-delete-btn" data-id="${item.id}"><i class="fas fa-times"></i></button>
            `;
            
            // Delete Listener
            itemEl.querySelector(".history-delete-btn").addEventListener("click", async function(e) {
                e.stopPropagation(); // prevent loading item
                const id = this.getAttribute("data-id");
                try {
                    const res = await fetch(`/api/history?id=${id}`, { method: 'DELETE' });
                    const resData = await res.json();
                    if (resData.status === "success") {
                        showToast("History Deleted", "Item removed successfully.", "info");
                        fetchHistory();
                        fetchLogs();
                    }
                } catch (e) {
                    showToast("Delete Failed", "Failed to delete history item.", "error");
                }
            });

            // Click listener to reload historical data
            itemEl.addEventListener("click", () => {
                // Load details depending on experiment type
                showToast("Loading History", `Reloading experiment log of type: ${item.experiment_type.replace('_', ' ')}`, "info");
                
                if (item.experiment_type === "preprocessing") {
                    switchTab("tab-preprocessing");
                    document.getElementById("preprocessInput").value = item.input_text;
                    populatePreprocessResults(item.output_data);
                } else if (item.experiment_type === "morph_analysis") {
                    switchTab("tab-morph-analysis");
                    document.getElementById("morphWordInput").value = item.input_text;
                    populateMorphResults(item.output_data);
                } else if (item.experiment_type === "morph_generation") {
                    switchTab("tab-morph-gen");
                    document.getElementById("morphGenInput").value = item.input_text;
                    // Mocking retrieval by running it or rebuilding from history
                    runMorphGen(item.input_text); // Run again to populate DataTable fully
                } else if (item.experiment_type === "stemming") {
                    switchTab("tab-stemming");
                    document.getElementById("stemInput").value = item.input_text;
                    populateStemResults(item.output_data);
                } else if (item.experiment_type === "pos_tagging") {
                    switchTab("tab-pos-tagger");
                    document.getElementById("posInput").value = item.input_text;
                    populatePosResults(item.output_data);
                } else if (item.experiment_type === "chunking") {
                    switchTab("tab-chunker");
                    document.getElementById("chunkerInput").value = item.input_text;
                    populateChunkResults(item.output_data);
                } else if (item.experiment_type === "all_experiments") {
                    // Load into dashboard and rerun
                    document.getElementById("dashboardInput").value = item.input_text;
                    runGlobalExperiment(item.input_text);
                }
            });

            container.appendChild(itemEl);
        });
    }

    // Search History trigger
    document.getElementById("historySearch").addEventListener("input", function() {
        fetchHistory(this.value);
    });

    // Clear History Button
    document.getElementById("btnClearHistory").addEventListener("click", async function() {
        if (confirm("Are you sure you want to clear all experiment logs from the history database?")) {
            try {
                const res = await apiPost('/api/history', { action: 'clear' });
                if (res.status === "success") {
                    showToast("Database Cleared", "All history entries deleted.", "info");
                    fetchHistory();
                    fetchLogs();
                }
            } catch (e) {
                showToast("Clear Failed", "Could not clear history.", "error");
            }
        }
    });

    // Refresh log console button
    document.getElementById("btnRefreshLogs").addEventListener("click", () => {
        fetchLogs();
        showToast("Logs Refreshed", "Server execution logs updated.", "info");
    });

    // ----------------------------------------------------------------------
    // 6. Experiment 1: Preprocessing Logic
    // ----------------------------------------------------------------------
    const btnPrepRun = document.getElementById("btnPrepRun");
    btnPrepRun.addEventListener("click", runPreprocessing);
    
    document.getElementById("btnPrepExample").addEventListener("click", () => {
        document.getElementById("preprocessInput").value = "NLP stands for Natural Language Processing! In 2026, AI models utilize NLTK, spaCy, and transformers. Let's filter out common stopwords like 'and', 'the', 'is', and punctuation marks.";
    });
    document.getElementById("btnPrepClear").addEventListener("click", () => {
        clearInput("preprocessInput", "prepOutputCard");
    });

    async function runPreprocessing() {
        const text = document.getElementById("preprocessInput").value.trim();
        if (!text) {
            showToast("Missing Input", "Please enter some text to preprocess.", "warning");
            return;
        }

        setLoading("btnPrepRun", true);
        try {
            const payload = {
                text: text,
                remove_stops: document.getElementById("prepOptStops").checked,
                remove_punct: document.getElementById("prepOptPunct").checked,
                remove_nums: document.getElementById("prepOptNums").checked,
                lowercase: document.getElementById("prepOptLower").checked
            };
            
            const res = await apiPost("/api/preprocess", payload);
            if (res.status === "success") {
                populatePreprocessResults(res.data);
                showToast("Experiment Complete", "Preprocessing successfully executed.", "success");
                fetchHistory();
                fetchLogs();
            }
        } catch (e) {
            showToast("Execution Error", e.message, "error");
        } finally {
            setLoading("btnPrepRun", false);
        }
    }

    function populatePreprocessResults(data) {
        const card = document.getElementById("prepOutputCard");
        card.querySelector(".output-placeholder").classList.add("d-none");
        const contentBox = card.querySelector(".output-content-box");
        contentBox.classList.remove("d-none");

        // Metrics
        document.getElementById("prepExecTime").innerText = `Execution: ${data.processing_time_ms}ms`;
        document.getElementById("prepMetricWords").innerText = data.word_count;
        document.getElementById("prepMetricChars").innerText = data.char_count;
        document.getElementById("prepMetricSents").innerText = data.sentence_count;

        // Render clean tokens as badges
        const tokenContainer = document.getElementById("prepTokensContainer");
        tokenContainer.innerHTML = "";
        
        if (data.clean_tokens.length === 0) {
            tokenContainer.innerHTML = `<span class="text-muted small">No clean tokens remaining after filtering.</span>`;
        } else {
            data.clean_tokens.forEach(tok => {
                const badge = document.createElement("span");
                badge.className = "nlp-token";
                badge.innerText = tok;
                tokenContainer.appendChild(badge);
            });
        }

        // --- Chart.js Frequency Chart ---
        const freqLabels = data.word_frequencies.map(f => f.word);
        const freqValues = data.word_frequencies.map(f => f.count);
        
        if (window.charts.prepFreq) {
            window.charts.prepFreq.destroy();
        }
        
        const labelColor = "#4b5563";
        const gridColor = "rgba(0,0,0,0.06)";

        const ctxFreq = document.getElementById("prepFreqChart").getContext("2d");
        window.charts.prepFreq = new Chart(ctxFreq, {
            type: "bar",
            data: {
                labels: freqLabels,
                datasets: [{
                    label: "Word Occurrences",
                    data: freqValues,
                    backgroundColor: "rgba(99, 102, 241, 0.65)",
                    borderColor: "rgba(99, 102, 241, 1)",
                    borderWidth: 1.5,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { ticks: { color: labelColor }, grid: { color: gridColor } },
                    y: { ticks: { color: labelColor, stepSize: 1 }, grid: { color: gridColor } }
                },
                plugins: {
                    legend: { labels: { color: labelColor } }
                }
            }
        });

        // --- Chart.js Distribution Doughnut Chart ---
        const distData = data.token_distribution;
        if (window.charts.prepDist) {
            window.charts.prepDist.destroy();
        }

        const ctxDist = document.getElementById("prepDistChart").getContext("2d");
        window.charts.prepDist = new Chart(ctxDist, {
            type: "doughnut",
            data: {
                labels: ["Words", "Stopwords", "Punctuation", "Numbers"],
                datasets: [{
                    data: [distData.words, distData.stopwords, distData.punctuation, distData.numbers],
                    backgroundColor: [
                        "rgba(16, 185, 129, 0.65)", // Green
                        "rgba(59, 130, 246, 0.65)", // Blue
                        "rgba(139, 92, 246, 0.65)", // Purple
                        "rgba(245, 158, 11, 0.65)"  // Orange
                    ],
                    borderColor: [
                        "rgba(16, 185, 129, 1)",
                        "rgba(59, 130, 246, 1)",
                        "rgba(139, 92, 246, 1)",
                        "rgba(245, 158, 11, 1)"
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: "right",
                        labels: { color: labelColor }
                    }
                }
            }
        });
    }

    // ----------------------------------------------------------------------
    // 7. Experiment 2: Morphological Analysis Logic
    // ----------------------------------------------------------------------
    const btnMorphRun = document.getElementById("btnMorphRun");
    btnMorphRun.addEventListener("click", runMorphAnalysis);

    document.querySelectorAll(".morph-shortcut").forEach(btn => {
        btn.addEventListener("click", function() {
            document.getElementById("morphWordInput").value = this.innerText;
            runMorphAnalysis();
        });
    });

    async function runMorphAnalysis() {
        const word = document.getElementById("morphWordInput").value.trim();
        if (!word) {
            showToast("Missing Input", "Please enter a word.", "warning");
            return;
        }
        if (word.includes(" ")) {
            showToast("Invalid Input", "Please enter a single word only.", "warning");
            return;
        }

        setLoading("btnMorphRun", true);
        try {
            const res = await apiPost("/api/morph-analysis", { word: word });
            if (res.status === "success") {
                populateMorphResults(res.data, word);
                showToast("Experiment Complete", "Morphological analysis complete.", "success");
                fetchHistory();
                fetchLogs();
            }
        } catch(e) {
            showToast("Execution Error", e.message, "error");
        } finally {
            setLoading("btnMorphRun", false);
        }
    }

    function populateMorphResults(data, inputWord) {
        const card = document.getElementById("morphOutputCard");
        card.querySelector(".output-placeholder").classList.add("d-none");
        const contentBox = card.querySelector(".output-content-box");
        contentBox.classList.remove("d-none");

        document.getElementById("morphExecTime").innerText = `Execution: ${data.processing_time_ms}ms`;
        
        // Split visual boxes
        document.getElementById("morphPrefix").innerText = data.prefix === "None" ? "Ø" : data.prefix;
        document.getElementById("morphRoot").innerText = data.root;
        document.getElementById("morphSuffix").innerText = data.suffix === "None" ? "Ø" : data.suffix;

        // Details table
        document.getElementById("morphDetailWord").innerText = inputWord || data.root;
        document.getElementById("morphDetailStructure").innerText = data.structure;
        document.getElementById("morphDetailLength").innerText = `${data.length} characters`;
    }

    // ----------------------------------------------------------------------
    // 8. Experiment 3: Morphological Generation Logic
    // ----------------------------------------------------------------------
    const btnMorphGenRun = document.getElementById("btnMorphGenRun");
    btnMorphGenRun.addEventListener("click", () => {
        const word = document.getElementById("morphGenInput").value.trim();
        runMorphGen(word);
    });

    document.querySelectorAll(".morph-gen-shortcut").forEach(btn => {
        btn.addEventListener("click", function() {
            document.getElementById("morphGenInput").value = this.innerText;
            runMorphGen(this.innerText);
        });
    });

    async function runMorphGen(word) {
        if (!word) {
            showToast("Missing Input", "Please enter a root word.", "warning");
            return;
        }
        if (word.includes(" ")) {
            showToast("Invalid Input", "Please enter a single root word only.", "warning");
            return;
        }

        setLoading("btnMorphGenRun", true);
        try {
            const res = await apiPost("/api/morph-generation", { word: word });
            if (res.status === "success") {
                populateMorphGenResults(res.data, res.processing_time_ms);
                showToast("Experiment Complete", "Morphological generation complete.", "success");
                fetchHistory();
                fetchLogs();
            }
        } catch(e) {
            showToast("Execution Error", e.message, "error");
        } finally {
            setLoading("btnMorphGenRun", false);
        }
    }

    function populateMorphGenResults(data, execTime) {
        const card = document.getElementById("morphGenOutputCard");
        card.querySelector(".output-placeholder").classList.add("d-none");
        const contentBox = card.querySelector(".output-content-box");
        contentBox.classList.remove("d-none");

        document.getElementById("morphGenExecTime").innerText = `Execution: ${execTime}ms`;

        // Destroy DataTable if it already exists
        if (window.dataTables.morphGen) {
            window.dataTables.morphGen.destroy();
        }

        const tbody = document.getElementById("morphGenTableBody");
        tbody.innerHTML = "";

        data.forEach(item => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td class="font-monospace">${item.root}</td>
                <td><strong class="text-success">${item.generated}</strong></td>
                <td><span class="badge bg-secondary">${item.type}</span></td>
                <td class="text-muted small">${item.description}</td>
            `;
            tbody.appendChild(tr);
        });

        // Initialize DataTable
        window.dataTables.morphGen = $('#morphGenTable').DataTable({
            responsive: true,
            pageLength: 10,
            lengthMenu: [5, 10, 25, 50],
            order: [[1, "asc"]],
            dom: '<"d-flex justify-content-between flex-wrap gap-2 mb-2"lf>rtip'
        });
    }

    // ----------------------------------------------------------------------
    // 9. Experiment 4: Stemming and Lemmatization Logic
    // ----------------------------------------------------------------------
    const btnStemRun = document.getElementById("btnStemRun");
    btnStemRun.addEventListener("click", runStemming);

    document.getElementById("btnStemExample").addEventListener("click", () => {
        document.getElementById("stemInput").value = "The active programmers decided to study computer programming. They were playing inside the playground after studying several documents.";
    });
    document.getElementById("btnStemClear").addEventListener("click", () => {
        clearInput("stemInput", "stemOutputCard");
    });

    async function runStemming() {
        const text = document.getElementById("stemInput").value.trim();
        if (!text) {
            showToast("Missing Input", "Please enter a sentence to stem.", "warning");
            return;
        }

        setLoading("btnStemRun", true);
        try {
            const res = await apiPost("/api/stemming", { text: text });
            if (res.status === "success") {
                populateStemResults(res.data);
                showToast("Experiment Complete", "Stemming and lemmatization finished.", "success");
                fetchHistory();
                fetchLogs();
            }
        } catch(e) {
            showToast("Execution Error", e.message, "error");
        } finally {
            setLoading("btnStemRun", false);
        }
    }

    function populateStemResults(data) {
        const card = document.getElementById("stemOutputCard");
        card.querySelector(".output-placeholder").classList.add("d-none");
        const contentBox = card.querySelector(".output-content-box");
        contentBox.classList.remove("d-none");

        document.getElementById("stemExecTime").innerText = `Execution: ${data.processing_time_ms}ms`;

        // Destroy DataTable if it already exists
        if (window.dataTables.stemCompare) {
            window.dataTables.stemCompare.destroy();
        }

        const tbody = document.getElementById("stemComparisonBody");
        tbody.innerHTML = "";

        data.comparison.forEach(item => {
            const tr = document.createElement("tr");
            
            // Highlight row if stem and lemma differ
            if (item.differs) {
                tr.className = "table-info-glass"; // custom css helper
            }
            
            let statusBadge = item.differs 
                ? '<span class="badge bg-warning text-dark"><i class="fas fa-divide"></i> Differ</span>'
                : '<span class="badge bg-success"><i class="fas fa-check"></i> Identical</span>';
                
            tr.innerHTML = `
                <td><strong>${item.word}</strong></td>
                <td><span class="badge bg-secondary font-monospace">${item.tag}</span></td>
                <td class="text-danger font-monospace">${item.porter}</td>
                <td class="text-warning font-monospace">${item.lancaster}</td>
                <td class="text-success font-monospace">${item.lemma}</td>
                <td>${statusBadge}</td>
            `;
            tbody.appendChild(tr);
        });

        // Initialize DataTable
        window.dataTables.stemCompare = $('#stemComparisonTable').DataTable({
            responsive: true,
            pageLength: 10,
            lengthMenu: [5, 10, 25, 50],
            dom: '<"d-flex justify-content-between flex-wrap gap-2 mb-2"lf>rtip'
        });

        // Explanations
        document.getElementById("stemExplStem").innerText = data.explanation.stemming_desc;
        document.getElementById("stemExplLemma").innerText = data.explanation.lemmatization_desc;
        document.getElementById("stemExplPorterLancaster").innerText = data.explanation.porter_vs_lancaster;
    }

    // ----------------------------------------------------------------------
    // 10. Experiment 5: POS Tagger Logic
    // ----------------------------------------------------------------------
    const btnPosRun = document.getElementById("btnPosRun");
    btnPosRun.addEventListener("click", runPosTagger);

    document.getElementById("btnPosExample").addEventListener("click", () => {
        document.getElementById("posInput").value = "Artificial intelligence makes fast computers run programs extremely quickly. The brave engineers solved structural problems easily.";
    });
    document.getElementById("btnPosClear").addEventListener("click", () => {
        clearInput("posInput", "posOutputCard");
    });

    async function runPosTagger() {
        const text = document.getElementById("posInput").value.trim();
        if (!text) {
            showToast("Missing Input", "Please enter a sentence to tag.", "warning");
            return;
        }

        setLoading("btnPosRun", true);
        try {
            const res = await apiPost("/api/pos-tagging", { text: text });
            if (res.status === "success") {
                populatePosResults(res.data);
                showToast("Experiment Complete", "Parts-of-speech tagging successful.", "success");
                fetchHistory();
                fetchLogs();
            }
        } catch(e) {
            showToast("Execution Error", e.message, "error");
        } finally {
            setLoading("btnPosRun", false);
        }
    }

    function populatePosResults(data) {
        const card = document.getElementById("posOutputCard");
        card.querySelector(".output-placeholder").classList.add("d-none");
        const contentBox = card.querySelector(".output-content-box");
        contentBox.classList.remove("d-none");

        document.getElementById("posExecTime").innerText = `Execution: ${data.processing_time_ms}ms`;

        // Render badges
        const badgeContainer = document.getElementById("posBadgesContainer");
        badgeContainer.innerHTML = "";

        data.tagged_words.forEach(item => {
            const badge = document.createElement("div");
            badge.className = "pos-word-badge";
            badge.innerHTML = `
                <span class="word">${item.word}</span>
                <span class="tag ${item.color_class}">${item.tag}</span>
            `;
            // Add tooltip for description
            badge.setAttribute("data-bs-toggle", "tooltip");
            badge.setAttribute("data-bs-title", item.description);
            badgeContainer.appendChild(badge);
        });

        // Initialize tooltips
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });

        // --- Chart.js POS Category Distribution ---
        const stats = data.statistics;
        const labels = ["Nouns", "Verbs", "Adjectives", "Adverbs", "Others"];
        const values = [stats.nouns, stats.verbs, stats.adjectives, stats.adverbs, stats.others];

        if (window.charts.posDist) {
            window.charts.posDist.destroy();
        }

        const labelColor = "#4b5563";
        const gridColor = "rgba(0,0,0,0.06)";

        const ctxPos = document.getElementById("posDistributionChart").getContext("2d");
        window.charts.posDist = new Chart(ctxPos, {
            type: "bar",
            data: {
                labels: labels,
                datasets: [{
                    label: "Tag Categories Count",
                    data: values,
                    backgroundColor: [
                        "rgba(59, 130, 246, 0.65)", // Nouns: Blue
                        "rgba(16, 185, 129, 0.65)", // Verbs: Green
                        "rgba(245, 158, 11, 0.65)",  // Adjectives: Orange
                        "rgba(139, 92, 246, 0.65)", // Adverbs: Purple
                        "rgba(107, 114, 128, 0.65)"  // Others: Gray
                    ],
                    borderColor: [
                        "rgba(59, 130, 246, 1)",
                        "rgba(16, 185, 129, 1)",
                        "rgba(245, 158, 11, 1)",
                        "rgba(139, 92, 246, 1)",
                        "rgba(107, 114, 128, 1)"
                    ],
                    borderWidth: 1.5,
                    borderRadius: 4
                }]
            },
            options: {
                indexAxis: 'y', // Horizontal bar chart
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { ticks: { color: labelColor, stepSize: 1 }, grid: { color: gridColor } },
                    y: { ticks: { color: labelColor }, grid: { color: gridColor } }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }

    // ----------------------------------------------------------------------
    // 11. Experiment 6: Syntactic Chunker Logic
    // ----------------------------------------------------------------------
    const btnChunkRun = document.getElementById("btnChunkRun");
    btnChunkRun.addEventListener("click", runChunker);

    // Reset default grammar
    document.getElementById("btnResetGrammar").addEventListener("click", () => {
        document.getElementById("chunkerGrammar").value = 
`NP: {<DT>?<JJ>*<NN.*>+}          # Noun Phrase
VP: {<MD>?<VB.*>+<RP>?}          # Verb Phrase
PP: {<IN><NP>}                   # Prepositional Phrase`;
        showToast("Grammar Reset", "Reset to default NP/VP/PP phrase grammar rules.", "info");
    });
    
    // Set default grammar on load
    document.getElementById("chunkerGrammar").value = 
`NP: {<DT>?<JJ>*<NN.*>+}          # Noun Phrase
VP: {<MD>?<VB.*>+<RP>?}          # Verb Phrase
PP: {<IN><NP>}                   # Prepositional Phrase`;

    document.getElementById("btnChunkExample").addEventListener("click", () => {
        document.getElementById("chunkerInput").value = "The smart student reads a very thick book in the library.";
    });
    document.getElementById("btnChunkClear").addEventListener("click", () => {
        clearInput("chunkerInput", "chunkerOutputCard");
    });

    async function runChunker() {
        const text = document.getElementById("chunkerInput").value.trim();
        const grammar = document.getElementById("chunkerGrammar").value.trim();
        
        if (!text) {
            showToast("Missing Input", "Please enter a sentence to parse.", "warning");
            return;
        }

        setLoading("btnChunkRun", true);
        try {
            const res = await apiPost("/api/chunking", { text: text, grammar: grammar });
            if (res.status === "success") {
                populateChunkResults(res.data);
                showToast("Experiment Complete", "Syntactic chunk parsing finished.", "success");
                fetchHistory();
                fetchLogs();
            }
        } catch(e) {
            showToast("Execution Error", e.message, "error");
        } finally {
            setLoading("btnChunkRun", false);
        }
    }

    function populateChunkResults(data) {
        const card = document.getElementById("chunkerOutputCard");
        card.querySelector(".output-placeholder").classList.add("d-none");
        const contentBox = card.querySelector(".output-content-box");
        contentBox.classList.remove("d-none");

        document.getElementById("chunkExecTime").innerText = `Execution: ${data.processing_time_ms}ms`;
        document.getElementById("chunkerBracketed").innerText = data.bracketed_text;

        // Render extracted phrase lists
        const listNP = document.getElementById("chunkerListNP");
        const listVP = document.getElementById("chunkerListVP");
        const listPP = document.getElementById("chunkerListPP");

        listNP.innerHTML = "";
        listVP.innerHTML = "";
        listPP.innerHTML = "";

        if (data.phrases.NP.length === 0) listNP.innerHTML = '<li class="text-muted small">No NP found.</li>';
        else data.phrases.NP.forEach(p => listNP.innerHTML += `<li>${p}</li>`);

        if (data.phrases.VP.length === 0) listVP.innerHTML = '<li class="text-muted small">No VP found.</li>';
        else data.phrases.VP.forEach(p => listVP.innerHTML += `<li>${p}</li>`);

        if (data.phrases.PP.length === 0) listPP.innerHTML = '<li class="text-muted small">No PP found.</li>';
        else data.phrases.PP.forEach(p => listPP.innerHTML += `<li>${p}</li>`);

        // Render Visual Parse Tree (Collapsible Tree Nodes)
        const treeContainer = document.getElementById("chunkTreeVisualizer");
        treeContainer.innerHTML = "";

        const rootUl = document.createElement("ul");
        rootUl.className = "tree-list";
        rootUl.innerHTML = buildHtmlTree(data.tree_data);
        treeContainer.appendChild(rootUl);
    }

    // Recursive JSON tree builder
    function buildHtmlTree(node) {
        if (!node) return "";
        
        if (node.type === "node") {
            let labelClass = "bg-primary-gradient text-white";
            if (node.label === "NP") labelClass = "badge-noun";
            else if (node.label === "VP") labelClass = "badge-verb";
            else if (node.label === "PP") labelClass = "badge-adverb";
            
            let html = `<li class="tree-branch">`;
            html += `<span class="tree-node-label" onclick="toggleBranch(this)"><i class="fas fa-chevron-down text-muted small"></i> <strong class="badge ${labelClass}">${node.label}</strong></span>`;
            html += `<ul class="tree-list mt-2">`;
            node.children.forEach(child => {
                html += buildHtmlTree(child);
            });
            html += `</ul>`;
            html += `</li>`;
            return html;
        } else {
            let tagClass = 'bg-secondary';
            if (node.tag.startsWith('NN')) tagClass = 'badge-noun';
            else if (node.tag.startsWith('VB')) tagClass = 'badge-verb';
            else if (node.tag.startsWith('JJ')) tagClass = 'badge-adjective';
            else if (node.tag.startsWith('RB') || node.tag === 'WRB') tagClass = 'badge-adverb';
            
            return `
                <li class="tree-branch">
                    <span class="tree-leaf-label">
                        <strong class="text-white">${node.word}</strong> 
                        <span class="badge ${tagClass} text-uppercase" style="font-size: 0.65rem;">${node.tag}</span>
                    </span>
                </li>
            `;
        }
    }

    // Toggle Collapsible Tree branches
    window.toggleBranch = function(el) {
        let list = el.nextElementSibling;
        let icon = el.querySelector('i');
        if (list.style.display === "none") {
            list.style.display = "block";
            icon.className = "fas fa-chevron-down text-muted small";
        } else {
            list.style.display = "none";
            icon.className = "fas fa-chevron-right text-muted small";
        }
    };

    // ----------------------------------------------------------------------
    // 12. Dashboard Unified Run All Experiments
    // ----------------------------------------------------------------------
    const btnDashRun = document.getElementById("btnDashRun");
    btnDashRun.addEventListener("click", () => {
        const text = document.getElementById("dashboardInput").value.trim();
        runGlobalExperiment(text);
    });

    document.getElementById("btnDashExample").addEventListener("click", () => {
        document.getElementById("dashboardInput").value = "Natural Language Processing (NLP) enables smart computers to read human writing easily. The researchers ran several complex experiments inside the modern laboratories.";
    });
    
    document.getElementById("btnDashClear").addEventListener("click", () => {
        document.getElementById("dashboardInput").value = "";
    });

    async function runGlobalExperiment(text) {
        if (!text) {
            showToast("Missing Input", "Please enter some text in the dashboard input area.", "warning");
            return;
        }

        setLoading("btnDashRun", true);
        try {
            const res = await apiPost("/api/run-all", { text: text });
            if (res.status === "success") {
                const data = res.data;
                showToast("Global Run Complete", "All NLP experiments processed successfully in real time!", "success");

                // Populate Preprocessing results
                document.getElementById("preprocessInput").value = text;
                populatePreprocessResults(data.preprocess);

                // Populate Morphological Analysis (use first word analyzed)
                const words = data.morph_analysis.words_analyzed;
                if (words && words.length > 0) {
                    const firstWord = words[0];
                    document.getElementById("morphWordInput").value = firstWord;
                    populateMorphResults(data.morph_analysis.results[firstWord], firstWord);
                }

                // Populate Morphological Generation (use root word)
                const genRoot = data.morph_generation.root_used;
                document.getElementById("morphGenInput").value = genRoot;
                populateMorphGenResults(data.morph_generation.results, 10.0);

                // Populate Stemming & Lemmatization results
                document.getElementById("stemInput").value = text;
                populateStemResults(data.stemming);

                // Populate POS Tagger results
                document.getElementById("posInput").value = text;
                populatePosResults(data.pos_tagging);

                // Populate Chunker results
                document.getElementById("chunkerInput").value = data.chunking.sentence_used;
                populateChunkResults(data.chunking.results);

                // Switch to Preprocessing view so the user immediately sees the results of the run!
                switchTab("tab-preprocessing");
                
                fetchHistory();
                fetchLogs();
            }
        } catch(e) {
            showToast("Global Run Failed", e.message, "error");
        } finally {
            setLoading("btnDashRun", false);
        }
    }

    // ----------------------------------------------------------------------
    // 13. CSV Export utilities
    // ----------------------------------------------------------------------
    window.downloadCSV = function(experimentType) {
        let csvContent = "data:text/csv;charset=utf-8,";
        let filename = `${experimentType}_results.csv`;

        if (experimentType === 'prep') {
            // Export preprocessed tokens
            const tokens = Array.from(document.querySelectorAll("#prepTokensContainer .nlp-token")).map(el => el.innerText);
            csvContent += "Token Index,Token\n";
            tokens.forEach((t, i) => {
                csvContent += `${i + 1},"${t.replace(/"/g, '""')}"\n`;
            });
        }
        else if (experimentType === 'morphGen') {
            // Export Morph Gen Table
            csvContent += "Root Word,Generated Word,Word Type,Description\n";
            const table = document.getElementById("morphGenTable");
            const rows = table.querySelectorAll("tbody tr");
            rows.forEach(r => {
                const cols = r.querySelectorAll("td");
                if (cols.length >= 4) {
                    csvContent += `"${cols[0].innerText}","${cols[1].innerText}","${cols[2].innerText}","${cols[3].innerText}"\n`;
                }
            });
        }
        else if (experimentType === 'stem') {
            // Export Stemming Comparison Table
            csvContent += "Original Word,POS Tag,Porter Stem,Lancaster Stem,WordNet Lemma\n";
            const table = document.getElementById("stemComparisonTable");
            const rows = table.querySelectorAll("tbody tr");
            rows.forEach(r => {
                const cols = r.querySelectorAll("td");
                if (cols.length >= 5) {
                    csvContent += `"${cols[0].innerText}","${cols[1].innerText}","${cols[2].innerText}","${cols[3].innerText}","${cols[4].innerText}"\n`;
                }
            });
        }
        else if (experimentType === 'pos') {
            // Export POS tagged words
            csvContent += "Word Index,Word,POS Tag\n";
            const badges = document.querySelectorAll("#posBadgesContainer .pos-word-badge");
            badges.forEach((b, i) => {
                const w = b.querySelector(".word").innerText;
                const t = b.querySelector(".tag").innerText;
                csvContent += `${i + 1},"${w.replace(/"/g, '""')}","${t}"\n`;
            });
        }

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast("CSV Exported", "Results downloaded as CSV successfully.", "info");
    };

    // Ensure dashboard is visible on initial browser open
    switchTab("tab-dashboard");

});
