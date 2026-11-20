# Calls and recordings source

The React presentation adapts Macro commit `5cff5f5fc4b2af805ff53a92203245e5be651609`:

- `apps/marketing/src/features/marketing/components/calls/CallRecord.tsx`: recording top bar, centered recording body, notes and transcript structure.
- `apps/marketing/src/features/marketing/components/calls/call-stories.css`: original 768px centered column, padding and 32px speaker/timestamp transcript grid geometry, translated into scoped `kw-call-*` selectors.
- `apps/web/src/features/block-call/component/CallTranscript.tsx`: timestamp seek, active segment highlighting, speaker/content row hierarchy.
- `apps/web/src/features/calls-view/views/calls-view.tsx`: recording library-to-detail navigation.

Original source notices remain in the upstream checkout. `apps/web/LICENSE` states `Copyright 2023 CoParse, Inc. All rights reserved.` This local source adaptation does not grant redistribution rights. No upstream demo people, photos, sample calls, simulated playback clocks or fabricated transcripts are included.

Audio playback uses the browser's real audio/video element. Audio blobs persist in IndexedDB, separately from the scoped recording metadata. Transcript and note editing use the shared real workspace record store. Microphone capture starts only on an explicit user click and stops its tracks on stop/unmount; a scoped activity event lets the parent shell show an active-recording indicator when the view is hidden.

Desktop file transcription calls the existing `audioStart` / `audioTranscribeFile` bridge using the original selected native path. Captured microphone blobs without a native path can be exported and reimported, or paired with an imported `.vtt`, `.srt` or JSON transcript. Voice-runtime failures are surfaced; speech recognition is never simulated. Live telephony/video calls and remote meeting providers are not connected by this adapter.
