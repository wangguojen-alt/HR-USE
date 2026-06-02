import React, { useState, useEffect, useRef } from "react";
import { 
  CircleDollarSign, 
  MapPin, 
  Compass, 
  Clock, 
  Footprints, 
  Package, 
  Heart, 
  MessageSquareMore, 
  RotateCw, 
  Copy, 
  Bookmark, 
  Check, 
  Download, 
  Share2, 
  Volume2, 
  Search,
  Sparkles,
  ClipboardList
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { database } from "./data";
import { Template } from "./types";

// Helper to map string scenario icons to Lucide components
const IconMap: { [key: string]: React.ComponentType<any> } = {
  CircleDollarSign,
  MapPin,
  Compass,
  Clock,
  Footprints,
  Package,
  Heart,
  MessageSquareMore,
};

export default function App() {
  // State
  const [selectedKey, setSelectedKey] = useState<string>("salary");
  const [templateIndex, setTemplateIndex] = useState<number>(0);
  const [customReason, setCustomReason] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedType, setCopiedType] = useState<string | null>(null); // 'all', 'keep', 'end'
  const [bookmarks, setBookmarks] = useState<Array<{ id: string; key: string; index: number; customText?: string }>>([]);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  
  // Audio Speech synthesis reference
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      synthRef.current = window.speechSynthesis;
    }
    // Load Bookmarks from localStorage
    const saved = localStorage.getItem("recruiter_bookmarks");
    if (saved) {
      try {
        setBookmarks(JSON.parse(saved));
      } catch (e) {
        console.error("Error reading bookmarks", e);
      }
    }
  }, []);

  const saveBookmarksToLocalStorage = (newBookmarks: typeof bookmarks) => {
    setBookmarks(newBookmarks);
    localStorage.setItem("recruiter_bookmarks", JSON.stringify(newBookmarks));
  };

  // Helper selectors
  const scenario = database[selectedKey];
  const templates = scenario.templates;
  const currentTemplate = templates[templateIndex] || templates[0];

  // Substitute {REASON} if custom scenario
  const getSubstitutedText = (text: string) => {
    if (selectedKey === "custom") {
      const reason = customReason.trim() || "自訂婉拒原因";
      return text.replace(/{REASON}/g, reason);
    }
    return text;
  };

  const processedKeep = getSubstitutedText(currentTemplate.keep);
  const processedEnd = getSubstitutedText(currentTemplate.end);

  const handleNextTemplate = () => {
    stopSpeaking();
    setTemplateIndex((prev) => (prev + 1) % templates.length);
  };

  const handleRandomTemplate = () => {
    stopSpeaking();
    let randomIndex = Math.floor(Math.random() * templates.length);
    if (randomIndex === templateIndex && templates.length > 1) {
      randomIndex = (randomIndex + 1) % templates.length;
    }
    setTemplateIndex(randomIndex);
  };

  const showToast = (type: string) => {
    setCopiedType(type);
    setTimeout(() => {
      setCopiedType(null);
    }, 2000);
  };

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text).then(() => {
      showToast(type);
    });
  };

  const copyAll = () => {
    const fullText = `【 求職者婉拒應對指南 - ${scenario.name === "其他 (自行輸入原因)" ? `其他 (${customReason.trim() || "自訂婉拒原因"})` : scenario.name} (${currentTemplate.style}) 】\n\n▶ (嘗試挽回)：\n${processedKeep}\n\n▶ (和平結束)：\n${processedEnd}`;
    copyToClipboard(fullText, "all");
  };

  // Toggle bookmark
  const isBookmarked = bookmarks.some(
    (b) => b.key === selectedKey && b.index === templateIndex && (selectedKey !== "custom" || b.customText === customReason)
  );

  const toggleBookmark = () => {
    if (isBookmarked) {
      const updated = bookmarks.filter(
        (b) => !(b.key === selectedKey && b.index === templateIndex && (selectedKey !== "custom" || b.customText === customReason))
      );
      saveBookmarksToLocalStorage(updated);
    } else {
      const newBookmark = {
        id: Date.now().toString(),
        key: selectedKey,
        index: templateIndex,
        customText: selectedKey === "custom" ? customReason : undefined
      };
      saveBookmarksToLocalStorage([...bookmarks, newBookmark]);
    }
  };

  const removeBookmarkRaw = (id: string) => {
    const updated = bookmarks.filter((b) => b.id !== id);
    saveBookmarksToLocalStorage(updated);
  };

  const handleSpeak = (text: string) => {
    if (!synthRef.current) return;
    
    if (isSpeaking) {
      stopSpeaking();
      return;
    }

    // Clean up current
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "zh-TW";
    utterance.rate = 1.0;
    utterance.onend = () => {
      setIsSpeaking(false);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
    };

    currentUtteranceRef.current = utterance;
    setIsSpeaking(true);
    synthRef.current.speak(utterance);
  };

  const stopSpeaking = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
    }
    setIsSpeaking(false);
  };

  const handleSelectScenario = (key: string) => {
    stopSpeaking();
    setSelectedKey(key);
    setTemplateIndex(0);
  };

  // Download logic
  const handleDownloadTxt = () => {
    const header = scenario.name === "其他 (自行輸入原因)" ? `其他 (${customReason.trim() || "自訂婉拒原因"})` : scenario.name;
    const fullText = `【 求職者婉拒應對指南 - ${header} (${currentTemplate.style}) 】
========================================
[ 嘗試挽回話術 ]
${processedKeep}

[ 和平結束與儲存人才 ]
${processedEnd}
========================================
下載時間: ${new Date().toLocaleString()}
祝您招募順利！`;

    const blob = new Blob([fullText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `婉拒應對話術-${scenario.name.substring(0, 4)}-${currentTemplate.style}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Standalone HTML Downloader - Includes full stylized content matching user mockup and embeds fully customized database
  const handleDownloadHtml = () => {
    const databaseJSON = JSON.stringify(database, null, 2);
    const htmlTemplate = `<!DOCTYPE html>
<html lang="zh-TW">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>求職者婉拒應對指南產生器 (離線分享版)</title>
    <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+TC:wght@300;400;500;700&display=swap');
      body { font-family: 'Inter', 'Noto Sans TC', sans-serif; }
    </style>
</head>
<body class="bg-slate-50 min-h-screen py-10 px-4 md:px-8">

    <div class="max-w-6xl mx-auto bg-white rounded-3xl shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 border border-slate-100">
        
        <div class="md:col-span-5 p-6 md:p-8 border-r border-slate-100 flex flex-col justify-between bg-slate-50/50">
            <div>
                <div class="flex items-center gap-2 mb-2">
                    <span class="bg-indigo-50 text-indigo-700 text-xs font-semibold px-2.5 py-1 rounded-full border border-indigo-100">離線分享版</span>
                </div>
                <h1 class="text-2xl font-bold text-slate-950 flex items-center gap-2 mb-6">
                    <i class="fa-regular fa-clipboard text-indigo-600"></i> 選擇婉拒情境
                </h1>
                
                <div class="space-y-2.5" id="scenarios-container"></div>

                <div id="custom-input-container" class="mt-4 hidden p-4 bg-white border border-slate-200/80 rounded-2xl shadow-sm transition-all">
                    <label class="block text-xs font-bold text-slate-600 mb-2 flex items-center gap-1">
                        <i class="fa-solid fa-pen text-indigo-500"></i> 請輸入求職者具體的婉拒原因：
                    </label>
                    <input type="text" id="custom-reason-input" placeholder="例如：已有其他 Offer、要出國進修..." 
                        class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                        oninput="updateCustomSpeech()">
                </div>
            </div>

            <div class="mt-8 space-y-2.5">
                <button onclick="generateSpeech()" class="w-full bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white font-semibold py-3 px-4 rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer text-sm">
                    <i class="fa-solid fa-rotate"></i> 隨機下一組話術
                </button>
                <button onclick="downloadTxt()" class="w-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 font-semibold py-3 px-4 rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer text-sm">
                    <i class="fa-solid fa-download text-slate-500"></i> 下載此組話術 (.txt)
                </button>
            </div>
        </div>

        <div class="md:col-span-7 p-6 md:p-8 bg-white flex flex-col justify-between">
            <div>
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-xl font-bold text-slate-950 flex items-center gap-2">
                        <i class="fa-solid fa-phone-volume text-indigo-600"></i> 您的應對指南
                    </h2>
                    <button onclick="copyToClipboard()" class="bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs border border-slate-200 font-bold py-2 px-4 rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer">
                        <i class="fa-regular fa-copy"></i> 複製全文
                    </button>
                </div>

                <div class="bg-slate-50/50 rounded-2xl border border-slate-100 p-6 flex-1 flex flex-col justify-between">
                    <div>
                        <div class="flex justify-between items-start border-b border-dashed border-slate-200/80 pb-4 mb-4">
                            <div>
                                <span class="text-indigo-950 font-bold text-lg block mb-1">【 求職者婉拒應對指南 】</span>
                                <span class="text-xs text-slate-500 block">當求職者婉拒時，請嘗試以下話術</span>
                            </div>
                        </div>

                        <div class="flex justify-between items-center bg-white border border-slate-200/70 rounded-xl px-4 py-3 mb-6 shadow-xs">
                            <div class="text-slate-800 font-medium text-sm">
                                <span class="text-xs text-slate-400 block font-normal">當前情境</span>
                                <span id="current-reason-tag" class="font-bold text-indigo-700 text-base">薪資不符預期</span> 
                                <span class="text-xs text-slate-500 ml-1.5 font-mono" id="style-tag">(優勢分析款)</span>
                            </div>
                        </div>

                        <div id="speech-content" class="space-y-5"></div>
                    </div>

                    <div class="text-right text-xs text-slate-400 pt-4 border-t border-slate-100 mt-6 font-medium">
                        ✦ 祝您招募順利 ✦
                    </div>
                </div>
            </div>
        </div>

    </div>

    <div id="toast" class="fixed bottom-5 right-5 bg-slate-950 text-white text-xs font-semibold py-3 px-5 rounded-xl shadow-lg opacity-0 transition-opacity duration-300 pointer-events-none">
        已複製到剪貼簿！
    </div>

    <script>
        const database = ${databaseJSON};

        let currentScenario = 'salary';
        let currentTemplateIndex = 0;

        function init() {
            const container = document.getElementById('scenarios-container');
            container.innerHTML = '';
            
            // Map our icons back to FontAwesome classes
            const iconMapping = {
                CircleDollarSign: 'fa-sack-dollar text-amber-500',
                MapPin: 'fa-car text-rose-500',
                Compass: 'fa-bullseye text-teal-500',
                Clock: 'fa-clock-rotate-left text-indigo-500',
                Footprints: 'fa-person-walking text-emerald-500',
                Package: 'fa-box-open text-amber-700',
                Heart: 'fa-people-roof text-fuchsia-500',
                MessageSquareMore: 'fa-regular fa-comment-dots text-slate-500'
            };

            Object.keys(database).forEach((key) => {
                const item = database[key];
                const checked = key === currentScenario ? 'checked' : '';
                const activeBg = key === currentScenario ? 'bg-indigo-50/50 border-indigo-200/80 text-indigo-950 ring-1 ring-indigo-100' : 'bg-white border-slate-200/70 text-slate-700 hover:bg-slate-50';
                
                const itemHtml = \`
                    <label id="label-\${key}" class="flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition select-none \${activeBg}">
                        <input type="radio" name="scenario" value="\${key}" \${checked} onchange="selectScenario('\${key}')" class="w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500">
                        <span class="flex items-center gap-2 text-sm font-semibold">
                            <i class="fa-solid \${iconMapping[item.iconName] || 'fa-info-circle'} w-5 text-center"></i> \${item.name}
                        </span>
                    </label>
                \`;
                container.insertAdjacentHTML('beforeend', itemHtml);
            });
            
            generateSpeech(true);
        }

        function selectScenario(key) {
            // Update selected classes visually
            const oldLabel = document.getElementById('label-' + currentScenario);
            if (oldLabel) {
                oldLabel.className = "flex items-center gap-3 p-3.5 rounded-xl border border-slate-200/70 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer transition select-none";
            }

            currentScenario = key;
            currentTemplateIndex = 0;

            const newLabel = document.getElementById('label-' + currentScenario);
            if (newLabel) {
                newLabel.className = "flex items-center gap-3 p-3.5 rounded-xl border border-indigo-200/80 bg-indigo-50/50 text-indigo-950 ring-1 ring-indigo-100 cursor-pointer transition select-none";
            }

            const customInputContainer = document.getElementById('custom-input-container');
            if (key === 'custom') {
                customInputContainer.classList.remove('hidden');
                document.getElementById('custom-reason-input').focus();
            } else {
                customInputContainer.classList.add('hidden');
            }

            generateSpeech(true);
        }

        function updateCustomSpeech() {
            if (currentScenario === 'custom') {
                generateSpeech(true);
            }
        }

        function generateSpeech(isReset = false) {
            const scenarioData = database[currentScenario];
            const templates = scenarioData.templates;
            
            if (!isReset) {
                currentTemplateIndex = (currentTemplateIndex + 1) % templates.length;
            }
            
            const currentTemplate = templates[currentTemplateIndex];
            
            let reasonTagName = scenarioData.name;
            let keepText = currentTemplate.keep;
            let endText = currentTemplate.end;

            if (currentScenario === 'custom') {
                const customReason = document.getElementById('custom-reason-input').value.trim() || "自訂婉拒原因";
                reasonTagName = \`其他 (\${customReason})\`;
                keepText = keepText.replace(/{REASON}/g, customReason);
                endText = endText.replace(/{REASON}/g, customReason);
            }
            
            document.getElementById('current-reason-tag').innerText = reasonTagName;
            document.getElementById('style-tag').innerText = \`(\${currentTemplate.style} - \${currentTemplateIndex + 1}/10)\`;
            
            const contentContainer = document.getElementById('speech-content');
            contentContainer.innerHTML = \`
                <div class="space-y-2">
                    <div class="flex items-center gap-2 font-bold text-indigo-700 text-sm">
                        <span class="bg-indigo-100 text-indigo-800 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded">轉折點</span>
                        <span>(嘗試挽回話術)：</span>
                    </div>
                    <div class="text-slate-800 bg-white p-4.5 rounded-2xl border border-slate-100 text-sm leading-relaxed shadow-xs">\${keepText}</div>
                </div>
                <div class="space-y-2 mt-4">
                    <div class="flex items-center gap-2 font-bold text-slate-500 text-sm">
                        <span class="bg-slate-200 text-slate-700 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded">緩衝點</span>
                        <span>(和平結束與儲蓄人才)：</span>
                    </div>
                    <div class="text-slate-800 bg-white p-4.5 rounded-2xl border border-slate-100 text-sm leading-relaxed shadow-xs">\strName = \${endText}</div>
                </div>
            \`.replace('strName = ', ''); // clean template typo safety
        }

        function getFullText() {
            const scenarioData = database[currentScenario];
            const currentTemplate = scenarioData.templates[currentTemplateIndex];
            let reasonTagName = scenarioData.name;
            let keepText = currentTemplate.keep;
            let endText = currentTemplate.end;

            if (currentScenario === 'custom') {
                const customReason = document.getElementById('custom-reason-input').value.trim() || "自訂婉拒原因";
                reasonTagName = \`其他 (\${customReason})\`;
                keepText = keepText.replace(/{REASON}/g, customReason);
                endText = endText.replace(/{REASON}/g, customReason);
            }

            return \`【 求職者婉拒應對指南 - \${reasonTagName} (\${currentTemplate.style}) 】\\n\\n▶ (嘗試挽回)：\\n\${keepText}\\n\\n▶ (和平結束)：\\n\${endText}\`;
        }

        function copyToClipboard() {
            const text = getFullText();
            navigator.clipboard.writeText(text).then(() => {
                const toast = document.getElementById('toast');
                toast.classList.remove('opacity-0');
                toast.classList.add('opacity-100');
                setTimeout(() => {
                    toast.classList.remove('opacity-100');
                    toast.classList.add('opacity-0');
                }, 2000);
            });
        }

        function downloadTxt() {
            const text = getFullText();
            const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = \`婉拒應對話術-\${database[currentScenario].name.substring(0, 4)}.txt\`;
            a.click();
            URL.revokeObjectURL(url);
        }

        init();
    </script>
</body>
</html>`;

    const blob = new Blob([htmlTemplate], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `求職者婉拒應對指南產生器-離線版.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Searching the database for matched words
  const getFilteredTemplatesCount = () => {
    if (!searchQuery.trim()) return 0;
    let count = 0;
    Object.keys(database).forEach((k) => {
      database[k].templates.forEach((t) => {
        if (
          t.keep.includes(searchQuery) ||
          t.end.includes(searchQuery) ||
          t.style.includes(searchQuery) ||
          database[k].name.includes(searchQuery)
        ) {
          count++;
        }
      });
    });
    return count;
  };

  const getFilteredTemplates = () => {
    if (!searchQuery.trim()) return [];
    const results: Array<{ key: string; index: number; style: string; scenarioName: string }> = [];
    Object.keys(database).forEach((k) => {
      const scen = database[k];
      scen.templates.forEach((t, index) => {
        if (
          t.keep.includes(searchQuery) ||
          t.end.includes(searchQuery) ||
          t.style.includes(searchQuery) ||
          scen.name.includes(searchQuery)
        ) {
          results.push({
            key: k,
            index,
            style: t.style,
            scenarioName: scen.name,
          });
        }
      });
    });
    return results;
  };

  const handleSearchResultClick = (key: string, idx: number) => {
    stopSpeaking();
    setSelectedKey(key);
    setTemplateIndex(idx);
    setSearchQuery("");
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col justify-between py-6 px-4 md:px-8 font-sans antialiased text-slate-900">
      <header className="max-w-6xl w-full mx-auto mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 text-xs font-semibold px-2.5 py-1 rounded-full border border-indigo-100 shadow-xs">
              <Sparkles className="w-3 h-3 text-indigo-500 animate-pulse" />
              高情商招募極簡版
            </span>
            <span className="bg-slate-100 text-slate-600 text-xs font-mono px-2 py-0.5 rounded border border-slate-200">
              Offline-Capable
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight flex items-center gap-2.5">
            <ClipboardList className="w-8 h-8 text-indigo-600" />
            求職者婉拒應對指南產生器
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            專為 HR 與招募主管量身打造，80 組經典實用話術隨選即用，有效留下良好雇主品牌形象。
          </p>
        </div>

        {/* Global Realtime Search Filter */}
        <div className="relative w-full sm:w-80">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="搜尋關鍵字（如：彈性、薪資）..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs transition-all"
          />
          {searchQuery && (
            <div className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-60 overflow-y-auto overflow-x-hidden divide-y divide-slate-100">
              <div className="p-2.5 text-[11px] font-bold text-slate-400 bg-slate-50 sticky top-0 flex justify-between">
                <span>搜尋結果 ({getFilteredTemplatesCount()} 組)</span>
                <button onClick={() => setSearchQuery("")} className="text-slate-500 hover:text-slate-700">清除</button>
              </div>
              {getFilteredTemplates().length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">查無相符的話術範本</div>
              ) : (
                getFilteredTemplates().map((res, i) => (
                  <button
                    key={i}
                    onClick={() => handleSearchResultClick(res.key, res.index)}
                    className="w-full text-left p-3 text-xs hover:bg-slate-55 flex flex-col gap-1 transition-colors cursor-pointer"
                  >
                    <span className="font-semibold text-slate-800">
                      [{res.scenarioName}] - {res.style}
                    </span>
                    <span className="text-slate-400 truncate max-w-full">
                      {database[res.key].templates[res.index].keep}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start flex-1">
        
        {/* Left Control Panel */}
        <section className="lg:col-span-5 flex flex-col gap-5">
          <div className="bg-white rounded-3xl border border-slate-200/60 shadow-xs p-6">
            <h2 className="text-base font-bold text-slate-950 mb-3.5 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-indigo-600"></span>
              請選擇婉拒原因情境
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {Object.keys(database).map((key) => {
                const item = database[key];
                const IconComponent = IconMap[item.iconName] || CircleDollarSign;
                const isSelected = key === selectedKey;
                return (
                  <button
                    key={key}
                    onClick={() => handleSelectScenario(key)}
                    id={`btn-scen-${key}`}
                    className={`flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "bg-indigo-50/50 border-indigo-200 text-indigo-950 ring-1 ring-indigo-50/80 font-semibold"
                        : "bg-white border-slate-200/70 text-slate-700 hover:bg-slate-50/80 hover:border-slate-300"
                    }`}
                  >
                    <div className={`p-2 rounded-xl transition-colors ${isSelected ? "bg-indigo-100/80 text-indigo-700" : "bg-slate-100 text-slate-500"}`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <span className="text-sm">{item.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Custom Reason input */}
            <AnimatePresence initial={false}>
              {selectedKey === "custom" && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
                    <label className="block text-xs font-bold text-slate-600 mb-2 flex items-center gap-1.5">
                      <MessageSquareMore className="w-3.5 h-3.5 text-indigo-600" />
                      自訂婉拒原因 (即時套入範本)
                    </label>
                    <input
                      type="text"
                      id="custom-input-box"
                      value={customReason}
                      onChange={(e) => setCustomReason(e.target.value)}
                      placeholder="例如：已有其他 Offer、要出國深造..."
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-600 transition"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Preset templates direct jump */}
          <div className="bg-white rounded-3xl border border-slate-200/60 shadow-xs p-6">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3.5">
              本情境話術精選 ({templates.length} 款)
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {templates.map((t, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    stopSpeaking();
                    setTemplateIndex(idx);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition ${
                    idx === templateIndex
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                  }`}
                >
                  {t.style}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Stats or Tips box */}
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-indigo-200 rounded-3xl p-6 relative overflow-hidden shadow-xs">
            <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 opacity-5">
              <ClipboardList className="w-48 h-48" />
            </div>
            <h4 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              高情商招募技巧提示
            </h4>
            <p className="text-xs leading-relaxed text-indigo-200/95">
              招募大師密技：當求職者婉拒時，採取「先肯定、再挽回、留後路」的三部曲，有 35%
              機率建立二次面試契機。若挽回不果，退一步熱絡地留置人才庫，是建立長久業界名聲的關鍵。
            </p>
          </div>
        </section>

        {/* Right Output Panel */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          <div className="bg-white rounded-3xl border border-slate-200/60 shadow-xs p-6 md:p-8 flex flex-col justify-between min-h-[550px]">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-5 mb-5">
                <div className="flex items-center gap-3">
                  <div className="p-3.5 bg-rose-50 text-rose-600 rounded-2xl">
                    <Volume2 className={`w-5 h-5 ${isSpeaking ? "animate-bounce" : ""}`} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-950 flex items-center gap-1.5">
                      高情商話術應對方案
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      點選下方複製或聆聽，可隨機切換 10 組精心打磨話術
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={toggleBookmark}
                    title={isBookmarked ? "移除我的收藏" : "加入我的收藏"}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isBookmarked
                        ? "bg-amber-50 border-amber-300 text-amber-500"
                        : "bg-white border-slate-200 hover:bg-slate-50 text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    <Bookmark className="w-4.5 h-4.5" fill={isBookmarked ? currentColorTheme() : "none"} />
                  </button>

                  <button
                    onClick={copyAll}
                    className="inline-flex items-center gap-1.5 bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold py-2.5 px-4 rounded-xl shadow-xs cursor-pointer transition-all"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    複製全文
                  </button>
                </div>
              </div>

              {/* Badges and switcher info */}
              <div className="flex flex-wrap items-center justify-between bg-slate-50/70 border border-slate-200/50 rounded-2xl px-4 py-3.5 mb-6 gap-3">
                <div className="text-slate-800 text-sm">
                  <span className="text-xs block text-slate-400 font-normal">當前婉拒情境</span>
                  <span className="font-extrabold text-indigo-950 text-emerald-950">
                    {selectedKey === "custom"
                      ? `其他 (${customReason.trim() || "自訂原因"})`
                      : scenario.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold bg-white px-2.5 py-1 rounded-lg border border-slate-200/80 text-indigo-700 shadow-2xs">
                    {currentTemplate.style}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    {templateIndex + 1}/10
                  </span>
                  <button
                    onClick={handleRandomTemplate}
                    className="p-1 px-2 text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/60 rounded-lg flex items-center gap-1 transition font-bold cursor-pointer"
                  >
                    <RotateCw className="w-3 h-3" />
                    換一組
                  </button>
                </div>
              </div>

              {/* Suffix Texts */}
              <div className="space-y-6">
                
                {/* 1. 嘗試挽回 */}
                <div className="relative group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100/50">
                      第一部曲：嘗試挽回話術
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleSpeak(processedKeep)}
                        title="播放語音語讀"
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => copyToClipboard(processedKeep, "keep")}
                        title="複製挽回話術"
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="bg-slate-50/50 text-slate-800 p-5 rounded-2xl border border-slate-100 text-sm leading-relaxed relative sm:text-base selection:bg-indigo-100">
                    {processedKeep}
                  </div>
                </div>

                {/* 2. 和平結束 */}
                <div className="relative group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/50">
                      第二部曲：和氣收尾與留存人才
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleSpeak(processedEnd)}
                        title="播放語音語讀"
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => copyToClipboard(processedEnd, "end")}
                        title="複製結束話術"
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="bg-slate-50/50 text-slate-800 p-5 rounded-2xl border border-slate-100 text-sm leading-relaxed relative sm:text-base selection:bg-indigo-100">
                    {processedEnd}
                  </div>
                </div>

              </div>
            </div>

            {/* Bottom Actions footer inside block */}
            <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-slate-100 mt-8">
              <button
                onClick={handleRandomTemplate}
                className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-4 rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer text-sm"
              >
                <RotateCw className="w-4 h-4" />
                產生本情境隨機話術
              </button>
              <button
                onClick={handleDownloadTxt}
                className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 font-semibold py-3 px-4 rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer text-sm"
              >
                <Download className="w-4 h-4 text-slate-500" />
                下載此話術 (.txt)
              </button>
              <button
                onClick={handleDownloadHtml}
                title="打包導出此獨立網頁，雙擊即可在本機用瀏覽器完美離線運行，適合分享給無法上網的同事"
                className="bg-white hover:bg-slate-50 text-indigo-700 border border-indigo-200/60 font-semibold py-3 px-4 rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer text-sm"
              >
                <Share2 className="w-4 h-4 text-indigo-600" />
                下載產生器網頁 (.html)
              </button>
            </div>
          </div>

          {/* Bookmarked lists panel */}
          {bookmarks.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200/60 shadow-xs p-6">
              <h3 className="text-sm font-bold text-slate-950 mb-3.5 flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-indigo-600" fill="currentColor" />
                我珍藏的應對指南 ({bookmarks.length} 組)
              </h3>
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {bookmarks.map((b) => {
                  const scenData = database[b.key];
                  const tmpl = scenData.templates[b.index];
                  if (!tmpl) return null;
                  
                  // Handle custom substitution
                  let keepSub = tmpl.keep;
                  if (b.key === "custom" && b.customText) {
                    keepSub = keepSub.replace(/{REASON}/g, b.customText);
                  }

                  return (
                    <div
                      key={b.id}
                      className="group flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:border-slate-200 bg-slate-50/30 transition-all gap-4 text-xs"
                    >
                      <button
                        onClick={() => {
                          setSelectedKey(b.key);
                          setTemplateIndex(b.index);
                          if (b.key === "custom" && b.customText) {
                            setCustomReason(b.customText);
                          }
                        }}
                        className="flex-1 text-left hover:text-indigo-600 transition truncate cursor-pointer"
                      >
                        <span className="font-bold text-slate-700 uppercase">
                          [{scenData.name === "其他 (自行輸入原因)" ? `其他 (${b.customText || "自訂"})` : scenData.name}]
                        </span>{" "}
                        <span className="text-indigo-700 font-bold mr-1">{tmpl.style}:</span>
                        <span className="text-slate-500 font-light truncate">{keepSub}</span>
                      </button>
                      <button
                        onClick={() => removeBookmarkRaw(b.id)}
                        className="text-slate-400 hover:text-red-500 opacity-60 hover:opacity-100 transition"
                        title="取消收藏"
                      >
                        移除
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

      </main>

      {/* Floating global Toast messages */}
      <AnimatePresence>
        {copiedType && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-slate-800 text-white text-xs font-semibold py-3 px-5 rounded-2xl shadow-xl flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-emerald-400" />
            <span>
              {copiedType === "all"
                ? "應對指南全文已成功複製！"
                : copiedType === "keep"
                ? "挽回話術已複製到貼簿！"
                : "結束話術已複製到剪貼簿！"}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="text-center text-xs text-slate-400 mt-12 py-5 border-t border-slate-100 max-w-6xl w-full mx-auto">
        <p>© 2026 婉拒應對話術產生器 · 讓每次婉拒都成為未來合作的伏筆。</p>
      </footer>
    </div>
  );

  function currentColorTheme() {
    return "#f59e0b"; // amber favorite accent
  }
}
