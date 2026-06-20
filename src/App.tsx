import React, { useState, useEffect } from "react";
import { 
  Flame, 
  Utensils, 
  Copy, 
  Check, 
  Sparkles, 
  Clock, 
  RotateCcw, 
  ShoppingBag, 
  Sliders, 
  ChefHat, 
  BookOpen, 
  TrendingUp, 
  History, 
  Trash2, 
  ChevronLeft, 
  ChevronRight, 
  Maximize2 
} from "lucide-react";

interface SavedRecipe {
  id: string;
  recipeText: string;
  detectedType: "ingredients" | "dish";
  input: string;
  title: string;
  timestamp: string;
}

export default function App() {
  const [userInput, setUserInput] = useState("");
  const [recipesHistory, setRecipesHistory] = useState<SavedRecipe[]>([]);
  const [currentRecipe, setCurrentRecipe] = useState<string | null>(null);
  const [currentRecipeType, setCurrentRecipeType] = useState<"ingredients" | "dish" | null>(null);
  const [currentRecipeInput, setCurrentRecipeInput] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"interactive" | "raw">("interactive");
  
  // Kitchen focus mode states (5ft distance reading mode)
  const [kitchenMode, setKitchenMode] = useState(false);
  const [kitchenStepIndex, setKitchenStepIndex] = useState(0);
  
  // Checkboxes trackers
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [checkedShopping, setCheckedShopping] = useState<Record<string, boolean>>({});

  const [copied, setCopied] = useState(false);

  // Load history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("cheatmeal_history");
      if (stored) {
        setRecipesHistory(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Could not load history", e);
    }
  }, []);

  // Save history helper
  const saveToHistory = (newRecipe: SavedRecipe) => {
    const updated = [newRecipe, ...recipesHistory.filter(r => r.input !== newRecipe.input)].slice(0, 15);
    setRecipesHistory(updated);
    try {
      localStorage.setItem("cheatmeal_history", JSON.stringify(updated));
    } catch (e) {
      console.error("Could not save history", e);
    }
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = recipesHistory.filter(r => r.id !== id);
    setRecipesHistory(updated);
    try {
      localStorage.setItem("cheatmeal_history", JSON.stringify(updated));
    } catch (err) {
      console.error(err);
    }
  };

  const clearAllHistory = () => {
    if (window.confirm("Clear all recipe history?")) {
      setRecipesHistory([]);
      localStorage.removeItem("cheatmeal_history");
    }
  };

  // Presets
  const ingredientPresets = [
    "bread, potato, green chutney, schezwan dressing",
    "maggi, egg, cheese cubes, diced onion, red chilli powder",
    "leftover chapati, paneer, sriracha, mayonnaise, capsicum",
    "ramen, crushed potato chips, garlic paste, mozzarella, butter"
  ];

  const dishPresets = [
    "Cheese Maggi Roll",
    "Pizza Shawarma",
    "Samosa Grilled Sandwich",
    "Schezwan Chilli Paneer Pav",
    "Loaded Fries Chaat"
  ];

  const triggerSearch = async (queryText: string) => {
    if (!queryText.trim()) return;
    setLoading(true);
    setError(null);
    setCurrentRecipe(null);
    setKitchenMode(false);
    setCompletedSteps({});
    setCheckedIngredients({});
    setCheckedShopping({});

    try {
      const res = await fetch("/api/recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: queryText }),
      });
      
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate street recipe");
      }

      setCurrentRecipe(data.recipe);
      setCurrentRecipeType(data.detectedType);
      setCurrentRecipeInput(data.input);

      // Try to parse recipe title to save cleanly in history
      let title = "Quick Street Bite";
      const titleMatch = data.recipe.match(/^##\s+(.*)/m);
      if (titleMatch && titleMatch[1]) {
        title = titleMatch[1].replace(/\[|\]/g, "").trim();
      }

      const newRecord: SavedRecipe = {
        id: Date.now().toString(),
        recipeText: data.recipe,
        detectedType: data.detectedType,
        input: data.input,
        title,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      saveToHistory(newRecord);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred. Please check your network and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerSearch(userInput);
  };

  const handleCopyRecipeText = () => {
    if (!currentRecipe) return;
    navigator.clipboard.writeText(currentRecipe);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Custom parser to map formatted markdown back to custom responsive components
  const parseRecipeDetails = () => {
    if (!currentRecipe) return null;

    let title = "Delicious Recipe";
    let prepTime = "05 MINS";
    let cookTime = "10 MINS";
    const ingredients: string[] = [];
    const shoppingList: string[] = [];
    const steps: { stepNum: string; action: string; time: string }[] = [];

    const lines = currentRecipe.split("\n");
    let currentSection: "none" | "ingredients" | "shopping" | "steps" = "none";

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      if (line.startsWith("## ")) {
        title = line.substring(3).trim();
        continue;
      }

      if (line.includes("Prep Time:") || line.includes("Cook Time:")) {
        const prepMatch = line.match(/Prep\s+Time:\s*\*?([^*|]+)\*?/i);
        const cookMatch = line.match(/Cook\s+Time:\s*\*?([^*|]+)\*?/i);
        if (prepMatch && prepMatch[1]) {
          prepTime = prepMatch[1].replace(/mins/g, "").replace(/min/g, "").toUpperCase().trim() + " MINS";
        }
        if (cookMatch && cookMatch[1]) {
          cookTime = cookMatch[1].replace(/mins/g, "").replace(/min/g, "").toUpperCase().trim() + " MINS";
        }
        continue;
      }

      if (line.startsWith("### Required Ingredients")) {
        currentSection = "ingredients";
        continue;
      } else if (line.startsWith("### Shopping List")) {
        currentSection = "shopping";
        continue;
      } else if (line.startsWith("### Cooking Steps")) {
        currentSection = "steps";
        continue;
      }

      if (currentSection === "ingredients" && line.startsWith("*")) {
        ingredients.push(line.substring(1).trim());
        continue;
      }
      if (currentSection === "shopping" && line.startsWith("*")) {
        shoppingList.push(line.substring(1).trim());
        continue;
      }

      if (currentSection === "steps") {
        if (line.includes("| Step |") || line.includes("| :--- |")) {
          continue;
        }
        const parts = line.split("|").map(p => p.trim());
        if (parts.length >= 4) {
          const stepNumStr = parts[1].replace(/\*/g, "").trim();
          const actionStr = parts[2].trim();
          const timeStr = parts[3].trim();
          
          if (stepNumStr && actionStr) {
            steps.push({
              stepNum: stepNumStr,
              action: actionStr,
              time: timeStr
            });
          }
        }
      }
    }

    return {
      title,
      prepTime,
      cookTime,
      ingredients,
      shoppingList,
      steps
    };
  };

  const parsedData = parseRecipeDetails();

  return (
    <div className="min-h-screen bg-vibrant-orange text-vibrant-dark flex flex-col font-sans selection:bg-vibrant-blue selection:text-white">
      
      {/* Neo-brutalist Header Navigation */}
      <nav className="flex justify-between items-center px-6 py-5 bg-vibrant-orange border-b-4 border-vibrant-blue">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-vibrant-blue rounded-xl flex items-center justify-center border-2 border-vibrant-dark shadow-[4px_4px_0px_0px_#1A1A1A]">
            <Flame className="h-6 w-6 text-white animate-pulse" />
          </div>
          <div>
            <span className="text-3xl font-black tracking-tighter text-white uppercase italic drop-shadow-[2px_2px_0px_#004E89]">
              CHEATMEAL
            </span>
            <span className="ml-2 text-[10px] font-black tracking-wider uppercase bg-vibrant-blue text-white px-2 py-0.5 rounded-md border border-white/20">
              PantryChef v2.4
            </span>
          </div>
        </div>
        
        <div className="flex gap-3">
          <button
            onClick={() => {
              setUserInput("bread, potato, schezwan sauce");
              triggerSearch("bread, potato, schezwan sauce");
            }}
            className="hidden sm:block px-4 py-2 bg-white/20 hover:bg-white/30 border-2 border-vibrant-blue rounded-full text-white font-bold text-xs uppercase tracking-wider transition-all"
          >
            Quick Scan
          </button>
          <button
            onClick={() => {
              setUserInput("");
              setCurrentRecipe(null);
              setKitchenMode(false);
            }}
            className="px-4 py-2 bg-vibrant-blue hover:bg-vibrant-blue/90 text-white rounded-full font-bold text-xs uppercase tracking-wider shadow-md hover:translate-y-[-1px] transition-all border-2 border-vibrant-dark"
          >
            Reset Engine
          </button>
        </div>
      </nav>

      {/* Main Grid Content Area */}
      <main className="flex-1 px-4 sm:px-6 md:px-8 pb-8 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Handlers, Inputs, Session Logs */}
        <aside className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Main Input Control Station with Neo-brutalist heavy solid shadow */}
          <div className="bg-white rounded-3xl p-6 shadow-[8px_8px_0px_0px_#004E89] border-4 border-vibrant-blue flex flex-col gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-vibrant-orange/10 rounded-full blur-2xl -z-10" />
            
            <div className="flex items-center gap-2 border-b-2 border-dashed border-vibrant-blue/20 pb-3">
              <ChefHat className="h-6 w-6 text-vibrant-blue" />
              <h2 className="text-lg font-extrabold uppercase tracking-tight text-vibrant-blue italic">
                Pantry Controller
              </h2>
            </div>

            <form onSubmit={handleFormSubmit} className="flex flex-col gap-3">
              <div>
                <label className="block text-[11px] font-black uppercase text-vibrant-blue tracking-widest mb-1.5">
                  Input Ingredients list or a Dish Name
                </label>
                <textarea
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder="E.g., bread, potato, schezwan sauce OR Pizza Shawarma..."
                  className="w-full bg-slate-50 border-3 border-vibrant-blue rounded-2xl p-4 text-sm font-bold text-vibrant-dark placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-vibrant-orange/40 transition-all h-28 resize-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={loading || !userInput.trim()}
                  onClick={() => triggerSearch(userInput)}
                  className="bg-vibrant-yellow hover:bg-vibrant-yellow/90 text-vibrant-blue font-black py-3.5 px-4 rounded-xl border-3 border-vibrant-blue transition-all text-xs uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer shadow-[2px_2px_0px_1px_#004E89] active:translate-y-[2px]"
                >
                  <Utensils className="h-4 w-4" />
                  <span>Analyze Pantry</span>
                </button>
                <button
                  type="submit"
                  disabled={loading || !userInput.trim()}
                  className="bg-vibrant-blue hover:bg-vibrant-blue/95 text-white font-black py-3.5 px-4 rounded-xl border-3 border-vibrant-dark transition-all text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[2px_2px_0px_1px_#1a1a1a] cursor-pointer disabled:opacity-40 active:translate-y-[2px]"
                >
                  {loading ? (
                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-yellow-300" />
                  )}
                  <span>Generate Recipe</span>
                </button>
              </div>
            </form>

            {/* Street Fusion Quick Presets */}
            <div className="mt-2 border-t border-dashed border-vibrant-blue/20 pt-4">
              <div className="flex items-center gap-1.5 mb-2.5">
                <TrendingUp className="h-4 w-4 text-vibrant-blue" />
                <span className="text-[11px] font-black text-vibrant-blue uppercase tracking-widest">
                  Quick Street Presets
                </span>
              </div>
              
              <div className="flex flex-col gap-3">
                <div>
                  <span className="text-[9px] font-black text-vibrant-blue block mb-1 tracking-wider uppercase">Ingredient Blueprints:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {ingredientPresets.map((preset, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setUserInput(preset);
                          triggerSearch(preset);
                        }}
                        className="text-[10px] font-bold bg-vibrant-yellow/7 flex-1 min-w-[120px] text-justify max-w-[240px] truncate border-2 border-vibrant-blue/40 hover:border-vibrant-blue text-vibrant-blue/90 hover:text-vibrant-blue px-2.5 py-1.5 rounded-lg transition-all"
                      >
                        {preset.slice(0, 38)}...
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[9px] font-black text-vibrant-blue block mb-1 tracking-wider uppercase">Street Classics:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {dishPresets.map((preset, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setUserInput(preset);
                          triggerSearch(preset);
                        }}
                        className="text-[10px] bg-vibrant-orange/10 hover:bg-vibrant-orange/20 text-vibrant-dark font-black px-2.5 py-1.5 rounded-lg border-2 border-vibrant-blue transition-all uppercase tracking-wide"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Persistent History session list inside yellowish aesthetic block */}
          <div className="bg-[#EFEFD0] rounded-3xl p-5 border-4 border-vibrant-blue shadow-[6px_6px_0px_0px_#004E89] flex flex-col max-h-[290px] overflow-hidden">
            <div className="flex items-center justify-between mb-3 border-b-2 border-vibrant-blue/10 pb-2">
              <h3 className="text-xs font-black text-vibrant-blue uppercase tracking-widest flex items-center gap-1.5">
                <History className="h-4 w-4" />
                <span>Session Logs ({recipesHistory.length})</span>
              </h3>
              {recipesHistory.length > 0 && (
                <button 
                  onClick={clearAllHistory}
                  className="text-rose-700 hover:text-rose-950 text-[10px] font-black flex items-center gap-1 transition-colors uppercase tracking-wider"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear Logs</span>
                </button>
              )}
            </div>

            {recipesHistory.length === 0 ? (
              <div className="text-center py-8 flex flex-col items-center justify-center text-vibrant-blue/60">
                <Utensils className="h-8 w-8 mb-1.5 opacity-30" />
                <span className="text-xs font-bold uppercase tracking-wide">Notebook is Empty</span>
              </div>
            ) : (
              <div className="overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                {recipesHistory.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setCurrentRecipe(item.recipeText);
                      setCurrentRecipeType(item.detectedType);
                      setCurrentRecipeInput(item.input);
                    }}
                    className={`flex items-center justify-between p-2.5 rounded-xl border-2 cursor-pointer transition-all ${
                      currentRecipeInput === item.input
                        ? "bg-white border-vibrant-blue shadow-[3px_3px_0px_0px_#004E89] text-vibrant-blue font-extrabold"
                        : "bg-white/40 border-vibrant-blue/30 hover:bg-white text-vibrant-dark"
                    }`}
                  >
                    <div className="flex flex-col min-w-0 pr-2">
                      <span className="text-xs font-black uppercase tracking-tight truncate">{item.title}</span>
                      <span className="text-[9px] font-mono font-bold text-vibrant-blue/70 flex items-center gap-1">
                        <span>{item.timestamp}</span>
                        <span>•</span>
                        <span className="uppercase">{item.detectedType}</span>
                      </span>
                    </div>
                    <button
                      onClick={(e) => deleteHistoryItem(item.id, e)}
                      className="text-vibrant-blue hover:text-rose-600 p-1 rounded transition-colors"
                      title="Remove record"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Right Column: Dynamic Recipe Output Screen */}
        <section className="lg:col-span-7 flex flex-col min-h-[500px]">
          
          {/* Default Welcome Board */}
          {!currentRecipe && !loading && !error && (
            <div className="bg-white rounded-[40px] p-10 shadow-[12px_12px_0px_0px_#004E89] border-4 border-vibrant-blue flex flex-col items-center justify-center text-center my-auto flex-1">
              <div className="w-16 h-16 bg-vibrant-yellow rounded-2xl flex items-center justify-center border-4 border-vibrant-blue shadow-[4px_4px_0px_0px_#004E89] mb-4 animate-bounce">
                <ChefHat className="h-8 w-8 text-vibrant-blue" />
              </div>
              <h3 className="text-3xl font-black italic uppercase text-vibrant-blue tracking-tighter">
                Cheatmeal Engine Ready
              </h3>
              <p className="text-slate-600 max-w-md text-sm mt-3 font-bold">
                A zero-nonsense, hyper-practical street culinary tool. Feed the engine with your ingredients list or dish name to formulate immediate visual steps.
              </p>
              
              <div className="mt-8 flex flex-col sm:flex-row gap-3 text-xs font-black uppercase tracking-wider">
                <span className="bg-vibrant-yellow/40 border-2 border-vibrant-blue text-vibrant-blue px-4 py-2 rounded-xl">
                  ● Input Pantry Ingredients
                </span>
                <span className="bg-vibrant-yellow/40 border-2 border-vibrant-blue text-vibrant-blue px-4 py-2 rounded-xl">
                  ● Absolute Food Metric
                </span>
              </div>
            </div>
          )}

          {/* Loader Simulator screen */}
          {loading && (
            <div className="bg-white rounded-[40px] p-10 shadow-[12px_12px_0px_0px_#004E89] border-4 border-vibrant-blue flex flex-col items-center justify-center text-center my-auto flex-1">
              <div className="relative mb-6">
                <div className="h-20 w-20 rounded-full border-4 border-vibrant-orange/20 border-t-vibrant-blue animate-spin" />
                <Flame className="h-10 w-10 text-vibrant-orange absolute top-5 left-5 animate-pulse" />
              </div>
              <h3 className="text-2xl font-black uppercase italic text-vibrant-blue tracking-tighter">
                Simmering Street-Fusion Blueprint...
              </h3>
              <p className="text-slate-500 text-xs max-w-sm mt-2 font-bold uppercase tracking-wider">
                Structuring absolute street cooking steps, checking ingredients, and ensuring direct formatting models.
              </p>
            </div>
          )}

          {/* Error Board */}
          {error && (
            <div className="bg-white rounded-[45px] p-8 shadow-[12px_12px_0px_0px_#004E89] border-4 border-vibrant-blue flex flex-col items-center justify-center text-center my-auto flex-1">
              <h3 className="text-2xl font-black text-rose-600 uppercase italic">Failed to Fire Up</h3>
              <p className="text-slate-700 text-sm font-bold mt-2">{error}</p>
              <button 
                onClick={() => triggerSearch(userInput || currentRecipeInput)} 
                className="mt-6 inline-flex items-center gap-2 bg-vibrant-blue hover:bg-vibrant-blue/90 text-white px-6 py-3 rounded-full text-xs font-black uppercase tracking-widest border-2 border-vibrant-dark shadow-md"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Retry Engine</span>
              </button>
            </div>
          )}

          {/* Main Recipe Output Blueprint Screen */}
          {currentRecipe && !loading && !error && (
            <div className="bg-white rounded-[40px] p-6 sm:p-8 md:p-10 shadow-[12px_12px_0px_0px_#004E89] border-4 border-vibrant-blue flex flex-col flex-1 gap-6">
              
              {/* Output control headers */}
              <div className="flex flex-wrap items-center justify-between pb-4 border-b-2 border-vibrant-blue/10 gap-3">
                
                {/* Mode Selector Tabs */}
                <div className="flex bg-[#EFEFD0] p-1 rounded-full border-2 border-vibrant-blue">
                  <button
                    onClick={() => { setActiveTab("interactive"); setKitchenMode(false); }}
                    className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all ${
                      activeTab === "interactive" && !kitchenMode
                        ? "bg-vibrant-blue text-white"
                        : "text-vibrant-blue/70 hover:text-vibrant-blue"
                    }`}
                  >
                    Interactive
                  </button>
                  <button
                    onClick={() => { setKitchenMode(true); setActiveTab("interactive"); setKitchenStepIndex(0); }}
                    className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1 ${
                      kitchenMode
                        ? "bg-rose-600 text-white animate-pulse"
                        : "text-vibrant-blue/70 hover:text-vibrant-blue"
                    }`}
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>5ft Board</span>
                  </button>
                  <button
                    onClick={() => { setActiveTab("raw"); setKitchenMode(false); }}
                    className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all ${
                      activeTab === "raw" && !kitchenMode
                        ? "bg-vibrant-blue text-white"
                        : "text-vibrant-blue/70 hover:text-vibrant-blue"
                    }`}
                  >
                    Raw Slate
                  </button>
                </div>

                {/* Info Logs & Copiers */}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-vibrant-blue/80 bg-vibrant-yellow font-black px-2.5 py-1.5 rounded-lg border border-vibrant-blue/20 uppercase">
                    {currentRecipeType} mode active
                  </span>
                  
                  <button
                    onClick={handleCopyRecipeText}
                    className="bg-slate-100 hover:bg-slate-200 border-2 border-vibrant-blue text-vibrant-blue p-2 rounded-xl transition-all font-black text-xs uppercase flex items-center gap-1.5 shadow-[2px_2px_0px_0px_#004E89]"
                    title="Copy Markdown code"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </button>
                </div>

              </div>

              {/* Parsed & Structured Inner Blueprint Frame */}
              <div className="flex-1 overflow-y-auto max-h-[580px] pr-1 scroll-container">
                
                {/* ----------------------------------------------------
                    KITCHEN MODE: GIANT READABLE CARD FOR DISTANT COOKING
                    ---------------------------------------------------- */}
                {kitchenMode && parsedData && (
                  <div className="flex flex-col gap-4 py-2">
                    <div className="flex items-center justify-between border-b-2 border-vibrant-blue/30 pb-3">
                      <div>
                        <span className="text-[10px] tracking-widest font-black text-rose-600 uppercase block mb-1">
                          5-Foot Distance Board Active
                        </span>
                        <h4 className="text-2xl font-black uppercase tracking-tighter text-vibrant-blue italic">
                          {parsedData.title}
                        </h4>
                      </div>
                      <button 
                        onClick={() => setKitchenMode(false)}
                        className="bg-vibrant-yellow hover:bg-vibrant-yellow/90 text-vibrant-blue border-2 border-vibrant-blue font-black rounded-xl text-xs uppercase px-3 py-1.5 shadow-[2px_2px_0px_0px_#004E89] transition-all"
                      >
                        Exit Board
                      </button>
                    </div>

                    {parsedData.steps.length > 0 ? (
                      <div className="flex flex-col gap-4 mt-2">
                        <div className="flex items-center justify-between text-xs font-black uppercase text-vibrant-blue/70">
                          <span>STEP {kitchenStepIndex + 1} OF {parsedData.steps.length}</span>
                          <span className="bg-[#EFEFD0] border-2 border-vibrant-blue px-3 py-1 rounded-full text-vibrant-dark">
                            ⏱️ Duration: {parsedData.steps[kitchenStepIndex].time}
                          </span>
                        </div>

                        {/* Huge visual steps placard card */}
                        <div className="my-3 bg-vibrant-yellow rounded-[30px] p-6 sm:p-10 border-4 border-vibrant-blue shadow-[8px_8px_0px_0px_#004E89] relative">
                          <span className="absolute top-4 left-4 font-mono text-7xl text-vibrant-blue/10 font-black tracking-widest leading-none">
                            {parsedData.steps[kitchenStepIndex].stepNum}
                          </span>
                          
                          <div className="text-center flex flex-col items-center justify-center min-h-[150px] relative z-10">
                            <p className="text-2xl sm:text-3xl font-black uppercase italic text-vibrant-dark tracking-tighter leading-snug">
                              {parsedData.steps[kitchenStepIndex].action}
                            </p>
                          </div>

                          {/* Complete Checkbox Toggle inside Placard */}
                          <div className="mt-4 flex justify-center">
                            <button
                              onClick={() => {
                                const key = `step-${kitchenStepIndex}`;
                                setCompletedSteps(prev => ({ ...prev, [key]: !prev[key] }));
                              }}
                              className={`px-6 py-3.5 rounded-full border-3 border-vibrant-blue text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-[3px_3px_0px_0px_#004E89] ${
                                completedSteps[`step-${kitchenStepIndex}`]
                                  ? "bg-emerald-500 text-white"
                                  : "bg-white text-vibrant-blue hover:bg-slate-100"
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <Check className="h-4.5 w-4.5 stroke-[3px]" />
                                <span>{completedSteps[`step-${kitchenStepIndex}`] ? "Step Complete!" : "Mark Ready"}</span>
                              </div>
                            </button>
                          </div>
                        </div>

                        {/* Page switches controls */}
                        <div className="flex gap-4 pt-4 border-t-2 border-vibrant-blue/10">
                          <button
                            disabled={kitchenStepIndex === 0}
                            onClick={() => setKitchenStepIndex(prev => prev - 1)}
                            className="bg-white hover:bg-slate-50 border-3 border-vibrant-blue p-3.5 rounded-xl text-vibrant-blue font-black uppercase tracking-wider transition-all flex items-center justify-center flex-1 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shadow-[3px_3px_0px_0px_#004E89] text-xs gap-1"
                          >
                            <ChevronLeft className="h-4 w-4 stroke-[3px]" />
                            <span>Previous Step</span>
                          </button>
                          
                          <button
                            disabled={kitchenStepIndex === parsedData.steps.length - 1}
                            onClick={() => setKitchenStepIndex(prev => prev + 1)}
                            className="bg-vibrant-blue hover:bg-vibrant-blue/90 border-3 border-vibrant-dark p-3.5 rounded-xl text-white font-black uppercase tracking-wider transition-all flex items-center justify-center flex-1 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shadow-[3px_3px_0px_0px_#1a1a1a] text-xs gap-1"
                          >
                            <span>Next Step</span>
                            <ChevronRight className="h-4 w-4 stroke-[3px]" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-center py-10 font-bold text-slate-500 text-sm">Steps are parsing... Fallback to raw markdown.</p>
                    )}
                  </div>
                )}

                {/* ----------------------------------------------------
                    RAW SLATE: RAW MARKDOWN FORMAT AS RETURNED
                    ---------------------------------------------------- */}
                {activeTab === "raw" && !kitchenMode && (
                  <div className="font-mono text-xs text-vibrant-blue leading-relaxed font-bold whitespace-pre-wrap bg-vibrant-yellow/50 border-3 border-vibrant-blue p-5 rounded-2xl select-all">
                    {currentRecipe}
                  </div>
                )}

                {/* ----------------------------------------------------
                    INTERACTIVE FOCUS VIEW: CUSTOM STYLED WIDGETS
                    ---------------------------------------------------- */}
                {activeTab === "interactive" && !kitchenMode && parsedData && (
                  <div className="flex flex-col gap-6">
                    
                    {/* Header display parameters */}
                    <header className="mb-4">
                      <h1 className="text-4xl sm:text-5xl font-black italic uppercase text-vibrant-blue leading-[0.9] tracking-tighter mb-4">
                        ## {parsedData.title}
                      </h1>
                      
                      {/* Metric widgets block */}
                      <div className="flex flex-wrap gap-4 sm:gap-6">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black uppercase text-gray-500 tracking-wider">Prep Time</span>
                          <span className="text-xl font-black italic tracking-tighter text-vibrant-dark">{parsedData.prepTime}</span>
                        </div>
                        <div className="h-8 w-[2px] bg-slate-300 self-center"></div>
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Cook Time</span>
                          <span className="text-xl font-black italic tracking-tighter text-rose-600">{parsedData.cookTime}</span>
                        </div>
                        <div className="h-8 w-[2px] bg-slate-300 self-center"></div>
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Vibe Profile</span>
                          <span className="text-xl font-black italic tracking-tighter text-emerald-600">STREET-STYLE</span>
                        </div>
                      </div>
                    </header>

                    {/* Double Columns for Ingredients list checklist & Shopping checklist */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Checkable Required Ingredients checklist card */}
                      <div className="bg-[#EFEFD0] p-5 rounded-3xl border-2 border-vibrant-blue flex flex-col gap-3">
                        <div className="flex items-center gap-1.5 pb-2 border-b border-vibrant-blue/15">
                          <span className="h-2.5 w-2.5 rounded-full bg-vibrant-blue"></span>
                          <h3 className="text-xs font-black uppercase text-vibrant-blue tracking-widest">
                            Required Ingredients
                          </h3>
                        </div>

                        {parsedData.ingredients.length === 0 ? (
                          <p className="text-slate-500 font-bold text-xs italic">Omitted, check raw slate.</p>
                        ) : (
                          <div className="flex flex-col gap-2">
                            {parsedData.ingredients.map((ing, idx) => (
                              <label
                                key={idx}
                                className={`flex items-start gap-2.5 p-2 rounded-xl border-2 cursor-pointer transition text-xs font-bold ${
                                  checkedIngredients[`ing-${idx}`]
                                    ? "bg-vibrant-blue/10 border-dashed border-vibrant-blue/30 text-slate-400 line-through decoration-slate-600"
                                    : "bg-white border-vibrant-blue hover:bg-slate-50 text-vibrant-dark shadow-[2px_2px_0px_0px_#004E89]"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={!!checkedIngredients[`ing-${idx}`]}
                                  onChange={() => {
                                    setCheckedIngredients(prev => ({ ...prev, [`ing-${idx}`]: !prev[`ing-${idx}`] }));
                                  }}
                                  className="mt-0.5 rounded border-vibrant-blue bg-white text-vibrant-blue accent-vibrant-blue h-4 w-4"
                                />
                                <span className="uppercase">{ing}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Checkable Shopping checklist card (Omitted if ingredients, shown if dish) */}
                      {currentRecipeType === "dish" || parsedData.shoppingList.length > 0 ? (
                        <div className="bg-[#EFEFD0] p-5 rounded-3xl border-2 border-vibrant-blue flex flex-col gap-3">
                          <div className="flex items-center gap-1.5 pb-2 border-b border-vibrant-blue/15">
                            <ShoppingBag className="h-4.5 w-4.5 text-vibrant-blue" />
                            <h3 className="text-xs font-black uppercase text-vibrant-blue tracking-widest">
                              ### Shopping List
                            </h3>
                          </div>

                          {parsedData.shoppingList.length === 0 ? (
                            <div className="p-4 bg-white/50 rounded-xl text-slate-500 text-xs font-bold italic border border-vibrant-blue/10 text-center">
                              No shopping items required. High-impact food processed using current pantry blocks only!
                            </div>
                          ) : (
                            <div className="flex flex-col gap-2">
                              {parsedData.shoppingList.map((shop, idx) => (
                                <label
                                  key={idx}
                                  className={`flex items-start gap-2.5 p-2 rounded-xl border-2 cursor-pointer transition text-xs font-bold ${
                                    checkedShopping[`shop-${idx}`]
                                      ? "bg-vibrant-blue/10 border-dashed border-vibrant-blue/30 text-slate-400 line-through decoration-slate-600"
                                      : "bg-white border-vibrant-blue hover:bg-slate-50 text-vibrant-dark shadow-[2px_2px_0px_0px_#004E89]"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={!!checkedShopping[`shop-${idx}`]}
                                    onChange={() => {
                                      setCheckedShopping(prev => ({ ...prev, [`shop-${idx}`]: !prev[`shop-${idx}`] }));
                                    }}
                                    className="mt-0.5 rounded border-vibrant-blue bg-white text-vibrant-blue accent-vibrant-blue h-4 w-4"
                                  />
                                  <span className="uppercase">{shop}</span>
                                </label>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="bg-slate-50 p-6 rounded-3xl border-2 border-dashed border-vibrant-blue/30 flex flex-col items-center justify-center text-center">
                          <Utensils className="h-8 w-8 text-slate-300 mb-2" />
                          <span className="text-xs font-black text-vibrant-blue uppercase tracking-wider">Inputs Provided Directly</span>
                          <p className="text-[11px] text-slate-500 mt-1 font-bold">Generated blueprint matches your raw items. Absolute zero cooking shopping needed!</p>
                        </div>
                      )}

                    </div>

                    {/* Step-by-Step interactive tables action workflow */}
                    <div className="border-t-2 border-vibrant-blue/15 pt-5 flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-black uppercase text-vibrant-blue tracking-widest">
                          ### Cooking Steps
                        </h3>
                        <span className="text-[10px] bg-rose-100 text-rose-700 font-extrabold px-2 py-0.5 rounded uppercase">
                          Touch rows to mark done
                        </span>
                      </div>

                      {parsedData.steps.length === 0 ? (
                        <p className="text-slate-500 text-xs font-bold italic">No steps returned cleanly or parsing table. See raw slate.</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse">
                            <thead>
                              <tr className="text-left border-b-2 border-slate-200">
                                <th className="pb-3 text-xs font-black uppercase text-slate-400 w-16">Step</th>
                                <th className="pb-3 text-xs font-black uppercase text-slate-400">Action</th>
                                <th className="pb-3 text-xs font-black uppercase text-slate-400 w-24 text-right">Time</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y-2 divide-slate-100">
                              {parsedData.steps.map((step, idx) => (
                                <tr
                                  key={idx}
                                  onClick={() => {
                                    setCompletedSteps(prev => ({ ...prev, [`step-${idx}`]: !prev[`step-${idx}`] }));
                                  }}
                                  className={`cursor-pointer transition-all ${
                                    completedSteps[`step-${idx}`]
                                      ? "bg-slate-50/70 opacity-40 text-slate-400 line-through"
                                      : "hover:bg-vibrant-orange/5"
                                  }`}
                                >
                                  <td className="py-4 font-black text-2.5xl text-vibrant-blue italic">
                                    {step.stepNum}
                                  </td>
                                  <td className="py-4 font-bold text-base leading-tight uppercase pr-4">
                                    {step.action}
                                  </td>
                                  <td className="py-4 text-right font-black uppercase tracking-tighter text-xs text-vibrant-blue">
                                    {step.time}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Bottom Actionable Strategy panel */}
                    <div className="mt-4 p-4.5 bg-vibrant-blue rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between text-white border-2 border-vibrant-dark gap-3 shadow-[4px_4px_0px_0px_#1A1A1A]">
                      <span className="font-extrabold uppercase italic tracking-wider text-xs leading-relaxed sm:max-w-[80%]">
                        Actionable Strategy: Layer sauces thoroughly & serve sizzling hot. Use a heavy cast tawa for ultimate street crispy texture!
                      </span>
                      <div className="flex gap-2 shrink-0">
                        <span className="w-8 h-8 rounded-full border-2 border-white/50 flex items-center justify-center font-black text-sm">✓</span>
                        <span className="w-8 h-8 rounded-full border-2 border-white/50 flex items-center justify-center font-black text-sm">?</span>
                      </div>
                    </div>

                  </div>
                )}

              </div>
            </div>
          )}

        </section>

      </main>

      {/* Footer Bar */}
      <footer className="h-14 bg-vibrant-blue border-t-4 border-vibrant-dark flex flex-col sm:flex-row sm:items-center px-6 justify-between text-white/90 shrink-0 gap-1.5 py-2.5 sm:py-0">
        <div className="flex flex-wrap gap-4 sm:gap-6 items-center">
          <span className="text-[10px] font-black uppercase tracking-widest">
            Cheatmeal Engine v2.4
          </span>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#FF6B35]">
            ● Status: High Protein Mode Off
          </span>
        </div>
        <span className="text-[10px] font-black uppercase tracking-widest sm:text-right">
          DEVELOPED FOR ZERO NONSENSE STREET COOKING ONLY
        </span>
      </footer>

    </div>
  );
}
