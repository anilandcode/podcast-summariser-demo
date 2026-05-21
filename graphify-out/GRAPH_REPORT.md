# Graph Report - podcast-summariser-demo  (2026-05-21)

## Corpus Check
- 31 files · ~7,742 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 158 nodes · 255 edges · 19 communities (16 shown, 3 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]

## God Nodes (most connected - your core abstractions)
1. `cn()` - 44 edges
2. `parsePodcastFeed()` - 7 edges
3. `getSpeechmaticsTranscript()` - 7 edges
4. `structureTranscript()` - 6 edges
5. `submitSpeechmaticsJob()` - 6 edges
6. `getSpeechmaticsJob()` - 6 edges
7. `Button()` - 5 edges
8. `textValue()` - 5 edges
9. `firstString()` - 5 edges
10. `Podcast Summariser Demo` - 5 edges

## Surprising Connections (you probably didn't know these)
- `Tabs()` --calls--> `cn()`  [EXTRACTED]
  components/ui/tabs.tsx → lib/utils.ts
- `TabsTrigger()` --calls--> `cn()`  [EXTRACTED]
  components/ui/tabs.tsx → lib/utils.ts
- `TabsContent()` --calls--> `cn()`  [EXTRACTED]
  components/ui/tabs.tsx → lib/utils.ts
- `Card()` --calls--> `cn()`  [EXTRACTED]
  components/ui/card.tsx → lib/utils.ts
- `CardHeader()` --calls--> `cn()`  [EXTRACTED]
  components/ui/card.tsx → lib/utils.ts

## Communities (19 total, 3 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.11
Nodes (9): estimateSeconds(), Home(), QUICK_FEEDS, Stage, TranscriptTurn, Badge(), badgeVariants, Button() (+1 more)

### Community 1 - "Community 1"
Cohesion: 0.14
Nodes (15): normalizeStructure(), stripJsonFences(), structureTranscript(), toTurns(), transcriptForStructurePrompt(), Chapter, Episode, FeedResponse (+7 more)

### Community 2 - "Community 2"
Cohesion: 0.24
Nodes (14): BodySchema, POST(), validateFeedUrl(), asArray(), attr(), feedImage(), findAudioUrl(), firstString() (+6 more)

### Community 3 - "Community 3"
Cohesion: 0.24
Nodes (14): GET(), RouteContext, getSpeechmaticsJob(), getSpeechmaticsTranscript(), normalizeSpeechmaticsTranscript(), parseSpeechmaticsResponse(), SpeechmaticsAlternative, speechmaticsBaseUrl() (+6 more)

### Community 4 - "Community 4"
Cohesion: 0.35
Nodes (10): cn(), SelectContent(), SelectGroup(), SelectItem(), SelectLabel(), SelectScrollDownButton(), SelectScrollUpButton(), SelectSeparator() (+2 more)

### Community 5 - "Community 5"
Cohesion: 0.25
Nodes (7): Card(), CardAction(), CardContent(), CardDescription(), CardFooter(), CardHeader(), CardTitle()

### Community 6 - "Community 6"
Cohesion: 0.25
Nodes (7): code:bash (SPEECHMATICS_API_KEY=), code:bash (pnpm install), Environment, Local Development, Podcast Summariser Demo, Smoke Test, Stack

### Community 7 - "Community 7"
Cohesion: 0.33
Nodes (4): metadata, playfair, spaceMono, ThemeProvider()

### Community 8 - "Community 8"
Cohesion: 0.29
Nodes (4): PopoverContent(), PopoverDescription(), PopoverHeader(), PopoverTitle()

### Community 9 - "Community 9"
Cohesion: 0.4
Nodes (5): Tabs(), TabsContent(), TabsList(), tabsListVariants, TabsTrigger()

### Community 10 - "Community 10"
Cohesion: 0.33
Nodes (5): Progress(), ProgressIndicator(), ProgressLabel(), ProgressTrack(), ProgressValue()

### Community 11 - "Community 11"
Cohesion: 0.33
Nodes (3): Input(), ScrollArea(), ScrollBar()

### Community 12 - "Community 12"
Cohesion: 0.33
Nodes (5): Direction, Interaction, Layout, Podcast Summariser Design Notes, Visual System

### Community 13 - "Community 13"
Cohesion: 0.6
Nodes (4): chunkText(), splitParagraphs(), splitSentences(), TextChunk

## Knowledge Gaps
- **26 isolated node(s):** `config`, `nextConfig`, `playfair`, `spaceMono`, `metadata` (+21 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `Community 4` to `Community 0`, `Community 5`, `Community 8`, `Community 9`, `Community 10`, `Community 11`?**
  _High betweenness centrality (0.311) - this node is a cross-community bridge._
- **Why does `Button()` connect `Community 0` to `Community 4`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Why does `Badge()` connect `Community 0` to `Community 4`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **What connects `config`, `nextConfig`, `playfair` to the rest of the system?**
  _26 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.11 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.14 - nodes in this community are weakly interconnected._