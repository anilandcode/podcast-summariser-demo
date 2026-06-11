# Graph Report - podcast-summariser-demo  (2026-06-11)

## Corpus Check
- 31 files · ~187,000 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 181 nodes · 282 edges · 15 communities (11 shown, 4 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cc08a070`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]

## God Nodes (most connected - your core abstractions)
1. `cn()` - 44 edges
2. `Podcast Summariser Design System` - 13 edges
3. `parsePodcastFeed()` - 7 edges
4. `getSpeechmaticsTranscript()` - 7 edges
5. `structureTranscript()` - 6 edges
6. `submitSpeechmaticsJob()` - 6 edges
7. `getSpeechmaticsJob()` - 6 edges
8. `Podcast Summariser Demo` - 6 edges
9. `Button()` - 5 edges
10. `textValue()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `POST()` --calls--> `structureTranscript()`  [EXTRACTED]
  app/api/structure/route.ts → lib/structure.ts
- `POST()` --calls--> `submitSpeechmaticsJob()`  [EXTRACTED]
  app/api/transcribe/route.ts → lib/speechmatics.ts
- `Tabs()` --calls--> `cn()`  [EXTRACTED]
  components/ui/tabs.tsx → lib/utils.ts
- `TabsTrigger()` --calls--> `cn()`  [EXTRACTED]
  components/ui/tabs.tsx → lib/utils.ts
- `TabsContent()` --calls--> `cn()`  [EXTRACTED]
  components/ui/tabs.tsx → lib/utils.ts

## Communities (15 total, 4 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.09
Nodes (14): CHAPTER_TONES, estimateSeconds(), formatTimestamp(), Home(), ProcessingPanel(), ProgressStudio(), QUICK_FEEDS, Stage (+6 more)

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
Cohesion: 0.09
Nodes (34): cn(), Card(), CardAction(), CardContent(), CardDescription(), CardFooter(), CardHeader(), CardTitle() (+26 more)

### Community 6 - "Community 6"
Cohesion: 0.22
Nodes (8): code:bash (SPEECHMATICS_API_KEY=), code:bash (pnpm install), Design Assets, Environment, Local Development, Podcast Summariser Demo, Smoke Test, Stack

### Community 7 - "Community 7"
Cohesion: 0.33
Nodes (4): metadata, playfair, spaceMono, ThemeProvider()

### Community 12 - "Community 12"
Cohesion: 0.11
Nodes (18): Accessibility, Components, Design Principles, Direction, Generated Assets, Intent, Interaction, Layout (+10 more)

### Community 13 - "Community 13"
Cohesion: 0.6
Nodes (4): chunkText(), splitParagraphs(), splitSentences(), TextChunk

## Knowledge Gaps
- **42 isolated node(s):** `config`, `nextConfig`, `spaceMono`, `metadata`, `QUICK_FEEDS` (+37 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `Community 4` to `Community 0`, `Community 5`?**
  _High betweenness centrality (0.258) - this node is a cross-community bridge._
- **Why does `Button()` connect `Community 5` to `Community 0`, `Community 4`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Why does `Badge()` connect `Community 0` to `Community 4`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **What connects `config`, `nextConfig`, `spaceMono` to the rest of the system?**
  _42 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.09 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.14 - nodes in this community are weakly interconnected._
- **Should `Community 4` be split into smaller, more focused modules?**
  _Cohesion score 0.09 - nodes in this community are weakly interconnected._