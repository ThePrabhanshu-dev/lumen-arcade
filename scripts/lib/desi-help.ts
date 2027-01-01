import type { DesiGame } from './desi-catalog';
import type { DesiContent } from './desi-content';

export interface DesiGameHelp {
  goal: string;
  controls: string;
  scoring: string;
  ending: string;
}

function numberParam(game: DesiGame, key: string, fallback: number): number {
  const value = game.params[key];
  return typeof value === 'number' ? value : fallback;
}

function stringParam(game: DesiGame, key: string, fallback: string): string {
  const value = game.params[key];
  return typeof value === 'string' ? value : fallback;
}

export function buildGameHelp(game: DesiGame, content: DesiContent): DesiGameHelp {
  const langKey = stringParam(game, 'lang', 'hi');
  const language = content.languages[langKey];
  const pairs = content.memories[game.variant]?.length ?? 6;
  const quizCount = content.quizzes[game.variant]?.length ?? 6;

  switch (game.engine) {
    case 'tiger-goats': {
      const tigers = numberParam(game, 'tigers', 3);
      const goats = numberParam(game, 'goats', 15);
      const need = numberParam(game, 'need', 5);
      return {
        goal: `Place ${goats} goats and trap all ${tigers} tigers so no tiger can move.`,
        controls:
          'Tap an empty point to place a goat. After placement, tap one goat and then a neighbouring empty point to move it. Use Level in the top bar to choose Easy, Normal, or Hard tigers.',
        scoring:
          'Each goat still on the board is worth 20 points. Trapping every tiger adds a 500 point bonus.',
        ending: `The round ends when the tigers capture ${need} goats (you lose) or when no tiger can move (you win).`,
      };
    }
    case 'mancala': {
      const pits = numberParam(game, 'pits', 7);
      const seeds = numberParam(game, 'seeds', 4);
      return {
        goal: `Finish with more stones than the computer on a ${pits}-pit board that starts with ${seeds} stones in each pit.`,
        controls:
          'Tap a non-empty pit in your bottom row. Its stones sow one by one around both rows. Use Level in the top bar to choose the computer skill: Easy, Normal, or Hard.',
        scoring:
          'Every stone left on your side counts once. Every captured stone counts twice. Finishing ahead adds a 150 point bonus.',
        ending:
          'The round ends when the timer reaches zero or when either row has no stone left to play.',
      };
    }
    case 'snakes': {
      const size = numberParam(game, 'size', 8);
      const goal = size * size - 1;
      return {
        goal: `Reach square ${goal} before the computer token.`,
        controls: 'Tap Roll die, or press Space, to roll. Your token moves on its own.',
        scoring:
          'Each square ahead is worth 10 points. Reaching the final square adds a 500 point bonus.',
        ending:
          'The first token to reach the final square wins. Overshooting the final square leaves the token in place.',
      };
    }
    case 'morris': {
      const pieces = numberParam(game, 'pieces', 9);
      return {
        goal: `Reduce the computer to two pieces or block every computer move. Each side starts with ${pieces} pieces.`,
        controls:
          'Tap an empty point to place a piece. Then tap your piece and a neighbouring empty point to move it along a line. With three pieces left, you may jump to any empty point. Use Level in the top bar to choose Easy, Normal, or Hard.',
        scoring:
          'Each piece you still have is worth 10 points. A win adds 500 points plus 20 for each piece left.',
        ending:
          'The round ends when one side is down to two pieces, has no legal move, or after 80 quiet moves without a capture.',
      };
    }
    case 'race': {
      const track = numberParam(game, 'track', 30);
      return {
        goal: `Reach home at square ${track} before the computer token.`,
        controls: 'Tap Roll die, or press Space, to roll. Your token moves forward by the roll.',
        scoring: 'Each square ahead is worth 8 points. Reaching home adds a 500 point bonus.',
        ending:
          'The first token to reach home wins. Landing on the rival token sends it back four squares.',
      };
    }
    case 'flick': {
      if (game.variant === 'carrom') {
        const coins = numberParam(game, 'coins', 9);
        const shots = numberParam(game, 'shots', 6);
        return {
          goal: `Pocket all ${coins} coins with ${shots} shots.`,
          controls:
            'Drag from the striker toward a coin and release to shoot. On a keyboard, tap Space to shoot and use the arrow keys to aim.',
          scoring:
            'Pocketed coins add points. Clearing the table adds 200 points plus 30 for each unused shot.',
          ending:
            'The round ends when every coin is pocketed, when your shots run out, or when the timer reaches zero. Pocketing the striker returns it to the base line.',
        };
      }
      if (game.variant === 'marbles') {
        const targets = numberParam(game, 'targets', 9);
        const shots = numberParam(game, 'shots', 5);
        return {
          goal: `Knock all ${targets} target marbles out of the ring with ${shots} flicks.`,
          controls:
            'Drag from your marble toward a target and release to flick. On a keyboard, tap Space to flick and use the arrow keys to aim.',
          scoring:
            'Each marble knocked out of the ring adds points. Clearing the ring adds a 250 point bonus plus 30 for each unused shot.',
          ending:
            'The round ends when every marble is out, when your flicks run out, or when the timer reaches zero.',
        };
      }
      const targets = numberParam(game, 'targets', 5);
      const shots = numberParam(game, 'shots', 5);
      return {
        goal: `Hit all ${targets} targets with ${shots} throws.`,
        controls:
          'Drag from the launch point toward a target and release to throw. On a keyboard, tap Space to throw and use the arrow keys to aim.',
        scoring:
          'Each hit target adds 80 points. Clearing every target adds 100 points plus 30 for each unused throw.',
        ending:
          'The round ends when every target is hit, when your throws run out, or when the timer reaches zero.',
      };
    }
    case 'street': {
      switch (game.variant) {
        case 'raid':
          return {
            goal: 'Collect glowing raid points and return to your bottom line to bank them.',
            controls:
              'Hold the field, or hold Space, to raid forward. Drag or use the arrow keys to move sideways. Release to retreat.',
            scoring:
              'Each glowing point adds 50 points to the raid. Points count only after you return to your bottom line.',
            ending:
              'The round ends when the timer reaches zero or when defenders catch you three times. A catch loses the points from that raid.',
          };
        case 'chase':
          return {
            goal: 'Stay ahead of the chaser for as long as you can.',
            controls:
              'Tap the left or right side of the field, or use the arrow keys, to switch lanes.',
            scoring: 'Each completed dodge adds 25 points.',
            ending:
              'The round ends when the chaser tags you three times or when the timer reaches zero.',
          };
        case 'lagori':
          return {
            goal: 'Knock down the seven-stone stack, then rebuild it before the defenders return.',
            controls:
              'Tap Throw ball, or press Space, when the power bar is in the gold zone. After a good throw, tap the seven stones in any order to rebuild the stack.',
            scoring:
              'A good throw and a quick rebuild add points. Rebuilding faster adds a larger time bonus.',
            ending:
              'The round ends when the timer reaches zero or when you lose all three lives from missed throws or slow rebuilds.',
          };
        case 'gilli':
          return {
            goal: 'Strike the falling gilli in the gold zone for a long hit.',
            controls: 'Tap Hit the gilli, or press Space, when the marker is in the gold zone.',
            scoring:
              'A clean hit scores more when the marker is near the centre of the gold zone. A hit near the edge scores less.',
            ending: 'The round ends after five hits or when the timer reaches zero.',
          };
        case 'hop':
          return {
            goal: 'Tap the numbered squares in the order the marker calls.',
            controls: 'Watch the called square, then tap it. Tap the correct square to hop on.',
            scoring: 'Each correct square adds points. A wrong square costs a life.',
            ending:
              'The round ends when you tap three wrong squares or when the timer reaches zero.',
          };
        case 'spin':
          return {
            goal: 'Keep the spinning top up with well-timed whips.',
            controls:
              'Tap Whip the top, or press Space, when the moving marker is in the gold zone.',
            scoring: 'A good whip adds points and spin. A near miss adds less than a centre hit.',
            ending:
              'The round ends when you miss three whips, when spin falls to zero, or when the timer reaches zero.',
          };
        case 'tug':
          return {
            goal: 'Win three pulls of the rope before the rival team.',
            controls:
              'Tap Left pull and Right pull in turn, or alternate the arrow keys. Two taps on the same side move you less.',
            scoring: 'Each pull won adds 100 points. Winning the match adds a 200 point bonus.',
            ending: 'The match ends when one team wins three pulls or when the timer reaches zero.',
          };
        case 'kite':
          return {
            goal: 'Fly the kite, collect glowing sparks, and avoid the red cutting lines.',
            controls:
              'Drag across the sky, or use the arrow keys, to steer. Hold to climb and release to glide down.',
            scoring: 'Each spark adds 50 points. Fresh sparks appear after you collect them all.',
            ending:
              'The round ends when your string is cut three times or when the timer reaches zero.',
          };
        case 'chairs':
          return {
            goal: 'Find a chair in all five musical rounds.',
            controls:
              'Watch the music meter. Tap Freeze, or press Space, when the music stops and the gold zone lights up.',
            scoring: 'Each correct freeze adds 100 points.',
            ending:
              'The game ends after five correct rounds or when you tap early or miss the music stop three times.',
          };
        default:
          return {
            goal: 'Win two races before the rival runner.',
            controls:
              'Tap Left step and Right step in turn, or alternate the arrow keys. Two taps on the same side move you less.',
            scoring: 'Each race won adds 80 points. Winning both races adds a 150 point bonus.',
            ending: 'The match ends when one runner wins two races or when the timer reaches zero.',
          };
      }
    }
    case 'word': {
      const name = language?.name ?? 'Hindi';
      if (game.variant === 'chain') {
        return {
          goal: 'Keep the word chain going with a title that starts with the last letter of the current title.',
          controls: 'Read the title shown, then tap the answer that starts with the right letter.',
          scoring: 'A correct answer adds 100 points.',
          ending:
            'The round ends when you give three wrong answers or when the timer reaches zero.',
        };
      }
      if (game.variant === 'meaning') {
        return {
          goal: `Read the ${name} word and choose its English meaning.`,
          controls: 'Tap the meaning that matches the word shown.',
          scoring: 'A correct answer adds 100 points.',
          ending:
            'The round ends when you give three wrong answers or when the timer reaches zero.',
        };
      }
      if (game.variant === 'spell') {
        return {
          goal: `Read the sound and meaning, then choose the matching ${name} word.`,
          controls: 'Tap the word that matches the sound and meaning shown.',
          scoring: 'A correct answer adds 100 points.',
          ending:
            'The round ends when you give three wrong answers or when the timer reaches zero.',
        };
      }
      return {
        goal: `Pick the ${name} word that begins with the big letter.`,
        controls: 'Look at the letter, then tap the word that begins with it.',
        scoring: 'A correct answer adds 100 points.',
        ending: 'The round ends when you give three wrong answers or when the timer reaches zero.',
      };
    }
    case 'quiz':
      return {
        goal: `Answer all ${quizCount} questions in this topic.`,
        controls: 'Tap the right answer. Read the short fact, then tap Next question.',
        scoring: 'A correct answer adds 100 points. Each life left at the end adds 30 points.',
        ending:
          'The game ends when you answer all questions, when you give three wrong answers, or when the timer reaches zero.',
      };
    case 'festival': {
      switch (game.variant) {
        case 'catch': {
          const good = stringParam(game, 'good', 'diya');
          const bad = stringParam(game, 'bad', 'wind');
          return {
            goal: `Catch ${good} and avoid ${bad}.`,
            controls: 'Drag across the field, or use the arrow keys, to move the tray.',
            scoring: `Each ${good} caught adds 30 points.`,
            ending: `The round ends when you catch three ${bad} or when the timer reaches zero.`,
          };
        }
        case 'pattern':
          return {
            goal: 'Copy the small pattern by changing the colour of each dot.',
            controls: 'Tap a dot to change its colour. Match all nine dots to the preview.',
            scoring:
              'Each completed pattern adds 150 points. Time left on the clock adds a bonus at the end.',
            ending: 'The round ends after three patterns or when the timer reaches zero.',
          };
        case 'rhythm':
          return {
            goal: 'Hit each beat when the marker reaches the gold zone.',
            controls: 'Tap Hit the beat, or press Space, when the marker enters the gold zone.',
            scoring:
              'A good hit adds 100 points plus a combo bonus. The tempo rises with each good hit.',
            ending: 'The round ends when three beats are missed or when the timer reaches zero.',
          };
        default:
          return {
            goal: 'Strike the pot when the needle is in the gold zone.',
            controls: 'Tap Stop, or press Space, while the moving needle crosses the gold zone.',
            scoring:
              'A hit in the gold zone adds 100 to 200 points. A hit near the centre scores more.',
            ending: 'The round ends after five attempts or when the timer reaches zero.',
          };
      }
    }
    case 'memory':
      return {
        goal: `Find all ${pairs} matching pairs.`,
        controls: 'Tap two cards to turn them over. If they do not match, they turn back.',
        scoring:
          'Each pair adds 100 points and each move costs 5 points. Finishing adds a bonus for fewer moves.',
        ending: 'The round ends as soon as every pair is matched.',
      };
    default:
      return {
        goal: 'Answer all eight maths questions.',
        controls: 'Read the question, then tap the right answer.',
        scoring:
          'A correct answer adds points. Each life left at the end adds 30 points, and time left adds a small bonus.',
        ending:
          'The game ends after eight questions, when you give three wrong answers, or when the timer reaches zero.',
      };
  }
}
