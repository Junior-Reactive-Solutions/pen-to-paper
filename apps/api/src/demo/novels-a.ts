import { photo, type DemoBook } from "./types";

export const NOVELS_A: DemoBook[] = [
  {
    slug: "the-lighthouse-keepers-daughter",
    title: "The Lighthouse Keeper's Daughter",
    subtitle: "A novel",
    logline:
      "When the lamp at Gull Point goes dark for the first time in ninety years, Maren must decide whether to keep her father's promise or break it to save a stranger.",
    blurb:
      "Maren Holt has lived her whole life at the edge of the map, in a lighthouse her family has kept for three generations. The rules are simple: the lamp is lit at dusk, the log is written at midnight, and no one rows out after dark.\n\nThen a boat drifts in without oars, carrying a young man who will not say where he came from, and a letter addressed to her mother, who has been dead for eleven years.",
    genre: "Literary fiction",
    cover: photo("1753462301083-82c7524d1e95"),
    age: 1,
    chapters: [
      {
        kind: "prologue",
        title: "The Log",
        synopsis: "Midnight, and an entry Maren's father never finished.",
        text: `The log of Gull Point Light was kept in a green clothbound book, and every night at midnight someone wrote in it. The wind, the weather, the ships that passed. Ninety years of it, in four different hands, and not a single night missed.

Maren found the gap on a Tuesday in October, while she was looking for something else. Her father's handwriting, small and upright, and then nothing. Half a line. "Lamp lit 5.42pm. Wind SW, rising. At 11.50 I saw" and then the page went on, white and careful, as if it were waiting for him to come back.

He had come back, of course. He had come back up the stairs that night and every night after, for eleven more years. But he had never finished the sentence, and he had never told her what he saw.`,
      },
      {
        title: "Dusk",
        synopsis: "An ordinary evening at the light, until the boat.",
        text: `The lamp was lit at dusk, and dusk came early now. Maren climbed the hundred and twelve steps with the oil can knocking against her knee, the way it had knocked against her father's, and against his mother's before him.

At the top the glass was cold. She wiped the lens with the soft cloth, the one that was only for the lens, and struck the match. There was always a moment, after the wick caught and before the great prism took the flame and threw it out across the water, when the room held its breath. She had loved that moment since she was six years old.

Below her the sea was the colour of slate. The fog was coming in from the south, low and slow, swallowing the rocks one by one. She watched it the way you watch a dog you do not quite trust.

That was when she saw the boat. It was small and grey and it had no oars, and it was turning in the current like a leaf in a gutter. There was someone lying in the bottom of it, and he was not moving.

Rule three. No one rows out after dark.

Maren looked at the lamp, steady and bright. Then she looked at the boat. Then she put down the oil can and went down the stairs two at a time.`,
      },
      {
        title: "The Stranger",
        synopsis: "He wakes, and he knows her mother's name.",
        text: `He slept for most of a day. She sat by the stove and watched him, and when the kettle boiled she did not let it whistle.

He was older than she had thought in the dark, perhaps twenty-five, with salt dried white in his eyebrows and a cut along his jaw that she had cleaned and closed with three of the butterfly stitches from the tin. He had nothing in his pockets but a pencil and a folded envelope, soft from the wet.

She did not read the envelope. She told herself that twice, and then she turned it over, only to see if there was a name. There was. It was her mother's.

When he woke he did not ask where he was. He looked at the window, at the lamp turning slowly above them, and he said, very quietly, "So it's still lit."

"It's always lit," Maren said.

He looked at her then, properly, and something in his face changed, the way the sea changes when a cloud moves off the sun. "You must be Maren," he said. "She said you would be tall."`,
      },
      {
        title: "What the Lamp Saw",
        synopsis: "Maren finishes her father's sentence.",
        text: `That night she took the green book down from the shelf and opened it to her father's half line, and she read it aloud to the stranger, because she could not think of anything else to do.

"At 11.50 I saw."

He was quiet for a long time. The fog pressed against the glass. Somewhere far out a ship's horn sounded, low and patient, and the lamp answered it the way it had answered every ship for ninety years.

"He saw a boat," the stranger said at last. "A small grey boat, with no oars. And a woman in it, who had decided to leave. He could have rowed out after her. He had the boat. He had the time." He turned the pencil over in his fingers. "But the lamp was lit, and there were ships, and a keeper does not leave the light."

Maren found she was holding the edge of the table.

"She made it to the mainland," he said. "She lived. She had another life, a quiet one. I was part of it. She wrote you a letter every year, and every year she did not send it." He held out the envelope. "This is the last one. She asked me to bring it by sea, the way she went."

Maren took the letter. Then she took the pencil from his hand, and in her own handwriting, under her father's, she finished the line.`,
      },
    ],
  },
  {
    slug: "rain-over-kampala",
    title: "Rain Over Kampala",
    logline:
      "Two strangers share a boda through a downpour, and a borrowed umbrella becomes the excuse for a year of almost-meetings.",
    blurb:
      "Nalwoga runs a small bookshop on Kampala Road that sells more airtime than books. Daniel is in the city for one week, to sign the papers that will sell his grandmother's house.\n\nThey meet on a Tuesday, in the kind of rain that turns streets into rivers, when the last boda at the stage has room for two. He leaves his umbrella behind. She keeps it. A year of rain later, she is still meaning to give it back.",
    genre: "Romance",
    cover: photo("1517328894681-0f5dfabd463c"),
    price: 5000,
    age: 3,
    chapters: [
      {
        title: "The Last Boda",
        synopsis: "A downpour, a stage, and one seat left.",
        free: true,
        text: `The rain in Kampala does not begin. It arrives, the way a guest arrives who has been expected for weeks and has finally decided to come all at once.

Nalwoga had closed the shop at half past six, which was early, because the sky over Nakasero had gone the colour of a bruise. By the time she reached the stage the first drops were the size of coins, and by the time she had argued the price down to something reasonable there was only one boda left and two people who needed it.

He was standing under the broken awning of the pharmacy, holding a large black umbrella that was doing nothing at all for his shoes. He had a folder pressed against his chest like a shield.

"You take it," he said. "I can wait."

"It will rain until midnight," she said. "You will wait until midnight."

The rider, who had heard this conversation many times, simply moved forward on his seat and patted the space behind him. "Two can fit," he said. "Ntinda side? Kisementi? We go."

They went. Daniel held the umbrella over both of them for exactly four seconds before the wind took it inside out, and Nalwoga laughed so hard she nearly lost her shoe on Kira Road.`,
      },
      {
        title: "The Umbrella",
        synopsis: "Left behind, and kept, for reasons she will not admit.",
        text: `He got off at Kisementi and was gone into the rain before she understood that the umbrella was still under her arm, broken and dripping and smelling faintly of someone else's cologne.

She meant to give it back. She told Brenda, who sold chapati next to the shop, that she meant to give it back, and Brenda looked at the umbrella drying in the corner and said, "Mm," in a way that meant several things.

It was a good umbrella. The handle was real wood, worn pale where a thumb had rested on it for years. Inside the canopy, in faded marker, someone had written a name, and it was not Daniel. It was Jajja Nakato, and a telephone number with only six digits, from a time when telephone numbers were shorter and people were easier to find.

On Thursday a man came into the shop asking for airtime, and for one moment, until he turned around, her heart did something she did not give it permission to do.

On Friday she wrote DANIEL on a piece of card and taped it to the umbrella, so that she would remember whose it was. As if she might forget.`,
      },
      {
        title: "Second Rain",
        synopsis: "A year later, the same stage, the same sky.",
        text: `The second time it rained like that, a year had passed, and she had stopped looking.

She had not stopped carrying the umbrella. It went with her to the shop and home again, through dry season and wet, mended now with black thread at the spokes. People asked her about it. She told them it was borrowed.

The stage was crowded, and the sky over Nakasero had gone the colour of a bruise, and she was arguing with a rider about the fare when someone behind her said, "Kisementi side? I can share."

She turned around slowly. He had a new folder, and wet shoes, and no umbrella at all.

"I came back to sign the last papers," Daniel said. "I sold the house. I kept looking for a bookshop that sells mostly airtime. There are a surprising number of them."

Nalwoga held out the umbrella. He looked at the card, at his own name in her handwriting, and then at her.

"You kept it," he said.

"It was my grandmother's," he said, before she could answer. "Jajja Nakato. She would have liked you. She liked anyone who argued with boda riders."

The rider patted the seat behind him. "Two can fit," he said.`,
      },
    ],
  },
  {
    slug: "the-salt-road",
    title: "The Salt Road",
    logline:
      "A girl who has never left her village walks the old salt road to the city, carrying a debt she did not make and a map she cannot read.",
    blurb:
      "Akello is fifteen when the salt traders stop coming and her uncle's debt falls on her shoulders. The road to the city is three hundred miles of white earth, and the only person who has walked it and come back is the old woman everyone says is mad.\n\nA story about distance, and stubbornness, and the strange kindness of people you meet only once.",
    genre: "Adventure",
    cover: photo("1793175324643-d078c9ac9253"),
    age: 6,
    chapters: [
      {
        title: "White Earth",
        synopsis: "The road begins at the edge of everything Akello knows.",
        text: `The road began at the last well, and Akello had never been past the last well in her life.

From there the land went white. Not the white of paper or of cloud, but a cracked and glittering white, the earth itself baked into plates that rang faintly when you walked on them. Her grandmother had told her that the salt was the sea's memory, that once, before anyone's grandmother, there had been water here as far as the eye could see.

She did not believe it. She did not believe it all the first day, walking with the sun on the back of her neck and the empty sack over her shoulder, and she did not believe it the first night either, lying on the hard ground with the stars so close and so many that she could not find the ones she knew.

On the second morning she licked her finger and touched it to the ground, and then to her tongue, and tasted the sea.`,
      },
      {
        title: "The Woman Who Came Back",
        synopsis: "Akello finds a guide she did not ask for.",
        text: `The old woman was sitting on a rock at the side of the road as if she had been waiting there for years, which perhaps she had.

"You are the Okello girl," she said. "The one with the uncle."

Akello did not answer. Everyone in the village knew about the uncle, and the debt, and the traders who had stopped coming. Everyone knew that the old woman, Min Lakot, had walked to the city and back when she was young, and that she had never been quite right since.

"You are going the wrong way," Min Lakot said.

"This is the salt road."

"It is a salt road. There were seven. Six of them go nowhere now." She stood up, slowly, leaning on a stick that had been carved into the shape of a fish. "I will show you the one that still arrives. In return you will carry my water, and you will listen to my stories, even the long ones."

"Especially the long ones," she added, when Akello opened her mouth.`,
      },
      {
        title: "The City",
        synopsis: "The end of the road is not what she expected.",
        text: `The city came up out of the white earth like something growing, first a smudge, then a shape, then a thousand shapes with smoke rising between them.

They had walked for nineteen days. Akello's feet had blistered and hardened and blistered again. She had heard the long stories, all of them, some twice. She had learned the names of the stars Min Lakot used, which were not the names her grandmother used, and she had learned that both sets of names were true.

At the gate the old woman stopped.

"This is as far as I go," she said. "I came here once and it was enough."

"But the debt," Akello said. "I don't know who to pay, or how much, or where."

Min Lakot smiled, and for the first time Akello saw that she had been beautiful once, and that she still was, in the way that the salt flats were beautiful. "Child," she said, "you have walked three hundred miles of the sea's memory. You know how to find your way to anything." She pressed the fish-shaped stick into Akello's hand. "Bring this back to me when you are done. I will be waiting on my rock."`,
      },
    ],
  },
];
