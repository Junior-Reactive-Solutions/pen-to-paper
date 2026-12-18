import { photo, type DemoPoem } from "./types";

const image = (
  id: string,
  average: string,
  overlay: { color: "ink" | "paper"; opacity: number },
  more: Record<string, unknown> = {},
  blur = 1,
) => ({
  background: {
    kind: "image",
    preset: "paper",
    url: photo(id, 1200),
    average,
    blur,
    focal: { x: 50, y: 50 },
  },
  overlay,
  ornament: "none",
  template: "bleed",
  font: "fraunces",
  align: "center",
  dropCap: false,
  ...more,
});

const preset = (p: "paper" | "linen" | "watercolour" | "night", more: Record<string, unknown>) => ({
  background: { kind: "preset", preset: p, blur: 0, focal: { x: 50, y: 50 } },
  overlay: { color: "ink", opacity: 0 },
  ornament: "none",
  template: "card",
  font: "literata",
  align: "center",
  dropCap: false,
  ...more,
});

export const POEMS: DemoPoem[] = [
  {
    slug: "what-the-roses-said",
    title: "What the Roses Said",
    genre: "romance",
    age: 2,
    aesthetic: image(
      "1588878237213-a2d39308dfdb",
      "#e9c6c4",
      { color: "paper", opacity: 0.72 },
      { ornament: "vine" },
      3,
    ),
    text: `You did not bring me roses.
You brought me a bag of mangoes
and the bus fare home,
and stood at the gate in the rain
pretending you were passing.

I have had roses.
They said what roses say
and then they browned in the jar.

The mangoes said: I thought of you
in the market, at noon,
when I had other things to buy.
I am still eating that sentence.`,
  },
  {
    slug: "the-thing-in-the-trees",
    title: "The Thing in the Trees",
    genre: "terror",
    age: 4,
    aesthetic: image(
      "1621840090029-08b00c831808",
      "#1f2a2c",
      { color: "ink", opacity: 0.5 },
      { font: "cormorant" },
    ),
    text: `Count the trees on the way home.
There are eleven. There have always been eleven.

Tonight there are twelve,
and the twelfth is closer to the path
than a tree should stand,
and it is the only one
that is not moving in the wind.

Do not count again.
Do not look at the place
where its branches should begin.
Walk. Walk the way you always walk.

Behind you, very softly,
the sound of something
learning how.`,
  },
  {
    slug: "a-complaint-to-the-moon",
    title: "A Complaint to the Moon",
    genre: "wit",
    age: 5,
    aesthetic: preset("linen", { template: "letter", font: "caveat", align: "left" }),
    text: `Dear Moon,
You have been praised enough.
Every poet with a window
has written you a letter,
and not one of them has mentioned
that you keep me up.

You are not silver. You are the colour
of a fluorescent tube in a clinic.
You are not a pearl. You are a lamp
someone left on in the next room.

Kindly set at a reasonable hour.
Yours, with no romance whatsoever,
the woman in the third-floor flat.`,
  },
  {
    slug: "the-chapel-path",
    title: "The Chapel Path",
    genre: "gothic",
    age: 7,
    aesthetic: image(
      "1777067165450-60573b8afd54",
      "#2d3328",
      { color: "ink", opacity: 0.55 },
      { font: "cormorant", ornament: "arch" },
    ),
    text: `The chapel path is overgrown,
the yew has swallowed half the stone,
and every name upon the wall
was carved by one hand, after all.

I walk it every Sunday, slow,
past graves of people I don't know,
and every week, in moss-soft green,
another name where none had been.

This morning, in the morning frost,
I found the letters, mostly lost,
and traced them with a frozen thumb.
They spelled the hour that I would come.`,
  },
  {
    slug: "after-the-leaves",
    title: "After the Leaves",
    genre: "sorrow",
    age: 8,
    aesthetic: image("1517964101322-a4cfaaf56e5b", "#4a3a2c", { color: "ink", opacity: 0.5 }),
    text: `I kept your coat on the hook
for one whole season,
long enough for the leaves
to turn and fall and rot into the gutter.

People said it would get easier.
It did not get easier.
It got quieter,
which is not the same thing.

Today I gave the coat away.
In the pocket, a receipt for bread,
a button, and a note in your hand
that said only: remember the milk.

I remembered the milk.`,
  },
  {
    slug: "the-storm-and-the-harbour",
    title: "The Storm and the Harbour",
    genre: "dramatic",
    age: 10,
    aesthetic: image(
      "1488278905738-514111aa236c",
      "#5b6a74",
      { color: "ink", opacity: 0.55 },
      { font: "literata", ornament: "crescent" },
    ),
    text: `Come, then. I have watched you gather
all afternoon on the horizon,
dark as a rumour, slow as a verdict.

Throw what you have.
The harbour wall was built by my grandfather
with stones he carried on his back,
and it has outlasted every one of you
that came before.

Break on it. Break.
I will stand on the end of the pier
with the salt in my teeth
and the lamp in my hand,
and when you are done
I will still be here.`,
  },
  {
    slug: "ode-to-the-office-kettle",
    title: "Ode to the Office Kettle",
    genre: "humorous",
    age: 11,
    aesthetic: preset("watercolour", { font: "fraunces", ornament: "quill" }),
    text: `O kettle, chipped and limescaled,
on whom our Mondays all depend,
who boils for seven minutes
and then clicks off before the end,

you have outlived three managers,
two printers and a fern.
You know the secret of the meeting
that the rest of us must learn:

that nothing said before the tea
will be remembered after,
and every great decision here
was made by you, with laughter.`,
  },
  {
    slug: "the-sky-over-my-mothers-house",
    title: "The Sky Over My Mother's House",
    genre: "emotional",
    age: 13,
    aesthetic: image(
      "1488866022504-f2584929ca5f",
      "#1a2233",
      { color: "ink", opacity: 0.4 },
      { font: "literata", ornament: "crescent" },
    ),
    text: `In the city there are no stars.
I had forgotten,
the way you forget a language
you spoke only as a child.

Then the power went out
in my mother's village,
and we sat on the step,
and there it was. All of it.

She named them for me, one by one,
names I had never heard,
names her mother gave her.
I did not write them down.

I am writing them down now.`,
  },
];
