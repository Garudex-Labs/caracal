/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

New conversation welcome, composer and suggested prompts.
*/
import { useMemo } from "react";
import { useApplications } from "@/platform/api/hooks";
import { leadSuggestion, type SuggestionId } from "@/platform/operator/view";
import { HeroComposer, type ComposerControls } from "./OperatorComposer";
import {
  HelpGlyph,
  KeyGlyph,
  LinkGlyph,
  PlugGlyph,
  RotateGlyph,
  TrimGlyph,
  type Glyph,
} from "./OperatorGlyphs";

const SUGGESTIONS: { id: SuggestionId; title: string; hint: string; icon: Glyph }[] = [
  {
    id: "registerApp",
    title: "Register an application",
    hint: "Register a managed application",
    icon: LinkGlyph,
  },
  {
    id: "connectProvider",
    title: "Connect a provider",
    hint: "Broker credentials for a resource",
    icon: PlugGlyph,
  },
  {
    id: "defineResource",
    title: "Define a resource",
    hint: "Protect an API or service",
    icon: TrimGlyph,
  },
  {
    id: "grant",
    title: "Grant access to a resource",
    hint: "Grant scoped access",
    icon: KeyGlyph,
  },
  {
    id: "rotate",
    title: "Rotate an application's credentials",
    hint: "Issue a fresh secret",
    icon: RotateGlyph,
  },
  {
    id: "explainDeny",
    title: "Why was a request denied?",
    hint: "Explain a policy decision",
    icon: HelpGlyph,
  },
];

// Short, clean openers for the new-chat hero. One is picked fresh on every mount - each refresh and
// each new session - so the empty state greets the operator differently each time instead of
// repeating one fixed line.
const HERO_GREETINGS = [
  "What are we operating?",
  "What's the move?",
  "Where do we start?",
  "What needs doing?",
  "Ready when you are.",
  "What's on deck?",
  "Let's make a change.",
  "What can I do?",
] as const;

// The new-conversation entry point: a centered prompt, the composer, and quick-action pills.
export function NewChatHero({
  value,
  onChange,
  onSubmit,
  onPick,
  pending,
  zoneId,
  model,
  onModelChange,
  controls,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onPick: (text: string) => void;
  pending: boolean;
  zoneId: string | null;
  model: string | null;
  onModelChange: (id: string | null) => void;
  controls: ComposerControls;
}) {
  const greeting = useMemo(
    () => HERO_GREETINGS[Math.floor(Math.random() * HERO_GREETINGS.length)],
    [],
  );

  // Lead the suggestions with the action that fits this zone's setup, leaving the rest in
  // their catalog order. The applications read is React Query cached and skipped until a zone is
  // active, so the empty state never blocks on the network to render.
  const apps = useApplications(zoneId);
  const suggestions = useMemo(() => {
    const lead = leadSuggestion((apps.data?.length ?? 0) > 0);
    const leadItem = SUGGESTIONS.find((item) => item.id === lead);
    if (!leadItem) return SUGGESTIONS;
    return [leadItem, ...SUGGESTIONS.filter((item) => item.id !== lead)];
  }, [apps.data]);

  return (
    <div className="scrollbar-thin flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="flex min-h-full flex-col items-center justify-center-safe px-4 py-6 sm:py-12">
        <div className="flex w-full max-w-2xl flex-col items-center gap-5 sm:gap-8">
          <div className="flex animate-fade-in flex-col items-center gap-2.5 text-center">
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {greeting}
            </h2>
          </div>

          <div className="w-full animate-fade-in">
            <HeroComposer
              value={value}
              onChange={onChange}
              onSubmit={onSubmit}
              pending={pending}
              model={model}
              onModelChange={onModelChange}
              controls={controls}
            />
          </div>

          <div className="flex w-full animate-fade-in flex-wrap justify-center gap-2">
            {suggestions.map((suggestion) => {
              const Icon = suggestion.icon;
              return (
                <button
                  key={suggestion.title}
                  onClick={() => onPick(suggestion.title)}
                  disabled={pending}
                  title={suggestion.hint}
                  className="group inline-flex min-h-8 max-w-full items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1 text-xs text-muted-foreground shadow-sm transition-colors hover:border-accent-purple/40 hover:bg-accent hover:text-foreground disabled:opacity-50"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-accent-purple" />
                  {suggestion.title}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
