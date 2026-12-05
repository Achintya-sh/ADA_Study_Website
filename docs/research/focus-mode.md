# Research notes: Focus mode and reading settings

Compiled 2026-12-06 for the v7 Focus mode (see `handover.md` section 15). It summarises what the research says about reading aids for dyslexia and about attention and feedback for ADHD, and which design rules the site took from it. Everything is written in our own words. Links are at the end of each part and in the source list.

**How to read this note**
- Each claim names its study. Where only one study supports a point, the note says so.
- Nothing here was re-tested by us. These are summaries of published results, not measurements of this site.
- Most of the evidence comes from children, not university students (see "Caveats").

---

## 1. Fonts and reading

### 1.1 "Dyslexia fonts" do not help

- **Meta-analysis.** Azzarello et al. (2026, *Annals of Dyslexia*) pooled 15 studies with 688 readers and 91 effect sizes. Dyslexia fonts such as OpenDyslexic and Dyslexie had no reliable effect on reading speed or accuracy: g = −0.04, 95% interval [−0.15, 0.07].
- **Single studies agree.**
  - Wery and Diliberto (2017): OpenDyslexic gave no gain.
  - Marinus et al. (2016): Dyslexie's 7% gain disappeared once Arial was given the same spacing. This suggests the benefit came from the spacing, not the letter shapes.
  - Kuster et al. (2018): 170 children, no benefit.
- **Bionic Reading** (bold first letters of each word): Snell (2024, *Acta Psychologica*) found no difference in reading time.

### 1.2 Lexend and Atkinson Hyperlegible

- **Lexend.** The speed claims come from its maker (lexend.com). We found no independent peer-reviewed study.
- **Atkinson Hyperlegible** (the site's default body font). The Braille Institute designed it to keep look-alike characters apart. We found no peer-reviewed reading-speed study.
- So neither font is offered because it is "proven faster". They are offered as choices (next point).

### 1.3 The best font differs between people

- Wallace et al. (2022, *ACM TOCHI*): each reader's fastest font was up to 35% faster than their slowest, with no change in comprehension. The fastest font was different for different people.
- The practical conclusion is to **let each reader choose**, rather than pick one font for everyone.

### 1.4 Spacing, size and line length

- **Letter spacing.** Zorzi et al. (2012, *PNAS*): adding 2.5 points of letter spacing roughly halved reading errors in 74 dyslexic children.
- **Letter spacing needs word spacing too.** Galliussi et al. (2020): wider letter spacing *without* wider word spacing slowed reading down. The site's "wider" setting therefore widens both.
- **Size.** Rello et al. (2013, 2016) recommend about 18 points; readability improved up to 18 points in a study of 104 readers.
- **Line length.**
  - Schneps et al. (2013): short lines helped the weakest dyslexic decoders.
  - The British Dyslexia Association style guide suggests 60 to 70 characters per line.
  - WCAG 2.2 success criterion 1.4.8 asks for at most 80 characters per line and a line height of about 1.5.

### 1.5 Text-to-speech has the best support

- Wood et al. (2018) meta-analysis: text-to-speech improved reading comprehension, g = 0.35. Of all the aids in this note, it has the strongest evidence.
- **RSVP** (showing one word at a time) helped university students with ADHD in one 2025 study (Moussaoui et al., *JINS*). Promising, but a single study, so the site does not build it.
- No controlled font trials exist for ADHD.

---

## 2. Attention and feedback (ADHD)

### 2.1 Rewards: frequent and immediate

- Luman, Oosterlaan and Sergeant (2005, review): reinforcement improves performance in ADHD, and more so when rewards are strong and immediate.
- Aase and Sagvolden (2006): with frequent reinforcement, children with ADHD and control children performed the same. With infrequent reinforcement, attention dropped in the ADHD group.

### 2.2 Colour and novelty: on the task, not around it

- Zentall (1985, 2005); Kofler et al. (2016): adding colour to the relevant, difficult parts of a task helped students with attention problems and hurt the control group. Novelty effects fade within a session.
- Forster et al. (2014): distractors unrelated to the task cost adults with ADHD more than other adults.
- In general, decorative "seductive details" reduce learning.

### 2.3 Background noise

- Nigg et al. (2024, meta-analysis): white or pink noise gave a small benefit for ADHD (g = 0.25) and a small harm for people without ADHD, in lab tasks. There are no studies of brown noise.
- Because the effect is small, task-based and harmful for some readers, the site does not add background noise.

### 2.4 Game "juice"

- Kao (2020); Kao et al. (2024, *CHI*): medium and high levels of feedback effects ("juice") beat both none and extreme levels, and only when the effect was tied to the player's own action.

### 2.5 Serious games

- EndeavorRx trial (Kollins et al., 2020): a small effect on attention.
- Meta-analyses of serious games show small effects in general.
- The lesson for this site: feedback effects can help a little, but they are not a treatment and should not be oversold.

### 2.6 Motion and accessibility

- WCAG 2.3.3 (animation from interactions): motion must respect the reader's reduced-motion preference. The site honours the system setting and also has its own "Reduce motion" switch.

---

## 3. Design rules taken from this

1. **Calm canvas.** Focus mode hides the sidebars and extras and uses quieter background colours, because irrelevant distractors cost attention (2.2).
2. **Stimulation only on task events.** Sparks, streaks and sound fire only when the reader does something: answers a quiz, finishes a walkthrough, marks a stop understood, solves a Ladder problem (2.2, 2.4).
3. **Fast feedback.** Effects start within about 150 ms of the action (2.1).
4. **Frequent small rewards, bigger celebrations for milestones.** Every correct answer gets a small reward; finishing a quiz or a stop gets a larger one (2.1, 2.4).
5. **Rotating colours.** Spark colours shift at each streak milestone, to slow habituation (2.2).
6. **Nothing moves unless the reader did something.** No idle animation (2.2, 2.6).
7. **Choice between Calm and Vivid+.** Added stimulation helps some readers and hurts others (2.2, 2.3), so it is opt-in.
8. **Font choice plus size, spacing and line length**, because the best font differs between people (1.3) and spacing, size and line length have the clearer evidence (1.4).
9. **Read aloud**, the best-supported aid (1.5).
10. **Left out on purpose:** OpenDyslexic and Bionic Reading (1.1), background noise (2.3) and RSVP (1.5, single study).

---

## 4. Caveats

- Most of this evidence comes from **children**, not university students. Effects in adults may be smaller or different.
- Several findings rest on **one study** (RSVP; the Lexend and Atkinson Hyperlegible design claims have none).
- Lab results (noise, distractors) may not carry over to studying at home.
- Feedback effects and reward schedules in these studies were not the same as the site's sparks and streaks; the site borrows the principles, not the exact settings.

---

## 5. Sources

**Fonts and reading**
- Azzarello et al. (2026), *Annals of Dyslexia*, meta-analysis of dyslexia fonts. https://strathprints.strath.ac.uk/97732/
- Wery and Diliberto (2017), OpenDyslexic. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5629233/
- Marinus et al. (2016), Dyslexie versus spaced Arial. https://pubmed.ncbi.nlm.nih.gov/27194598/
- Kuster et al. (2018), 170 children. doi:10.1007/s11881-017-0154-6
- Snell (2024), *Acta Psychologica*, Bionic Reading. https://pubmed.ncbi.nlm.nih.gov/38723450/
- Lexend, maker's claims: https://www.lexend.com
- Wallace et al. (2022), *ACM TOCHI*, font choice and reading speed. doi:10.1145/3502222
- Zorzi et al. (2012), *PNAS*, letter spacing. https://pmc.ncbi.nlm.nih.gov/articles/PMC3396504/
- Galliussi et al. (2020), letter and word spacing. doi:10.1007/s11881-020-00194-x
- Rello et al. (2013, 2016), font size and readability.
- Schneps et al. (2013), short lines. https://pmc.ncbi.nlm.nih.gov/articles/PMC3776763
- WCAG 2.2, text spacing and visual presentation. https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html
- Wood et al. (2018), text-to-speech meta-analysis. https://pmc.ncbi.nlm.nih.gov/articles/PMC5494021/
- Moussaoui et al. (2025), *JINS*, RSVP and ADHD.

**Attention**
- Luman, Oosterlaan and Sergeant (2005), reinforcement in ADHD. doi:10.1016/j.cpr.2004.11.001
- Aase and Sagvolden (2006), frequent versus infrequent reinforcement. https://pubmed.ncbi.nlm.nih.gov/16671929/
- Zentall (1985, 2005); Kofler et al. (2016), colour and novelty. https://pubmed.ncbi.nlm.nih.gov/27131918/
- Forster et al. (2014), distractors in adult ADHD. doi:10.1037/neu0000020
- Nigg et al. (2024), white and pink noise. https://pubmed.ncbi.nlm.nih.gov/38428577/
- Kao (2020); Kao et al. (2024), *CHI*, game juice. https://spiral.imperial.ac.uk/entities/publication/253c32f5-d124-4a23-88b5-9aaaf114608d
- Kollins et al. (2020), EndeavorRx; serious-game meta-analyses. https://pubmed.ncbi.nlm.nih.gov/33334505/
- WCAG 2.1, animation from interactions (2.3.3). https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions
