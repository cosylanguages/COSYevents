# shared/audio

27 MP3 files, 31 MB. Nothing here is fetched until a visitor asks for it: the
music plays only after the button is pressed, and a voiceover plays only on a
deck that has one mapped.

## music/ — 9 tracks

`background1.mp3` … `background9.mp3`, played as a shuffled, low-volume
playlist by `shared/js/club-music.js` (`trackUrl(n)` builds
`shared/audio/music/background<n>.mp3`). Adding a tenth track means changing the
number in that function and shipping the file; there is no playlist manifest.
`scripts/test_club_music.js` guards the player, not the track list.

## wonder/ — 18 recordings

`draft1.mp3` … `draft18.mp3`, mapped 1:1 to deck filenames in
`shared/js/wonder-voiceover.js` (`SESSION_AUDIO`). The mapping is exact: every
file on disk is referenced, and every referenced deck exists.

Coverage: 18 of the 27 English *I Couldn't Help But Wonder* decks have a
voiceover. The 11 French and 22 Russian wonder decks have none, and the widget
is silent there rather than broken. A localized deck would need its own
recording; the mapping is by filename, so a translated deck with the same
filename would play the English audio unless it gets its own entry.

## Naming

`draftN` is the recording's own name, kept from when the decks were drafts. It
carries no meaning a reader can use, and the numbers do not match session
numbers. Renaming to `wonder-<slug>.mp3` would make the folder legible, but the
files are 31 MB of binary already in git history, so the rename buys clarity at
the cost of a full re-upload — worth doing only if the recordings are being
re-cut anyway.
