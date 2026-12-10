/**
 * Emoji metadata used by the picker.
 * ---------------------------------------------------------------------------
 * Emoji 15.0, generated from Unicode CLDR annotations. Each row is
 * emoji|name|keywords|group|skin tone variants; rows are ordered as Unicode lists them.
 * Parsed once on first use and shared by every picker on the page.
 */

export interface EmojiRecord {
  /** Ready to render, without a skin tone applied. */
  emoji: string;
  /** Readable name, also the accessible name of the cell. */
  name: string;
  /** Lowercase search terms. */
  keywords: string[];
  /** Index into EMOJI_GROUPS. */
  group: number;
  /** Light to dark variants, empty when the emoji has no skin tone. */
  skins: string[];
}

export const EMOJI_GROUPS = ["Smileys & People","Animals & Nature","Food & Drink","Travel & Places","Activities","Objects","Symbols","Flags"] as const;

/** Shown under Popular until something has been picked. */
export const DEFAULT_RECENT = ["😀","😂","🥰","😍","😊","👍","🔥","❤️","🎉","🙏","👏","😭","😅","😎","🤔","💯","✨","🚀"];

const RAW = `😀|grinning face|face,grin|0|
😃|grinning face with big eyes|face,mouth,open,smile|0|
😄|grinning face with smiling eyes|eye,face,mouth,open,smile|0|
😁|beaming face with smiling eyes|eye,face,grin,smile|0|
😆|grinning squinting face|face,laugh,mouth,satisfied,smile|0|
😅|grinning face with sweat|cold,face,open,smile,sweat|0|
🤣|rolling on the floor laughing|face,floor,laugh,rofl,rolling,rotfl|0|
😂|face with tears of joy|face,joy,laugh,tear|0|
🙂|slightly smiling face|face,smile|0|
🙃|upside-down face|face,upside-down|0|
🫠|melting face|disappear,dissolve,liquid,melt|0|
😉|winking face|face,wink|0|
😊|smiling face with smiling eyes|blush,eye,face,smile|0|
😇|smiling face with halo|angel,face,fantasy,halo,innocent|0|
🥰|smiling face with hearts|adore,crush,hearts,in love|0|
😍|smiling face with heart-eyes|eye,face,love,smile|0|
🤩|star-struck|eyes,face,grinning,star|0|
😘|face blowing a kiss|face,kiss|0|
😗|kissing face|face,kiss|0|
☺️|smiling face|face,outlined,relaxed,smile|0|
😚|kissing face with closed eyes|closed,eye,face,kiss|0|
😙|kissing face with smiling eyes|eye,face,kiss,smile|0|
🥲|smiling face with tear|grateful,proud,relieved,smiling,tear,touched|0|
😋|face savoring food|delicious,face,savouring,smile,yum|0|
😛|face with tongue|face,tongue|0|
😜|winking face with tongue|eye,face,joke,tongue,wink|0|
🤪|zany face|eye,goofy,large,small|0|
😝|squinting face with tongue|eye,face,horrible,taste,tongue|0|
🤑|money-mouth face|face,money,mouth|0|
🤗|smiling face with open hands|face,hug,hugging,open hands,smiling face|0|
🤭|face with hand over mouth|whoops|0|
🫢|face with open eyes and hand over mouth|amazement,awe,disbelief,embarrass,scared,surprise|0|
🫣|face with peeking eye|captivated,peep,stare|0|
🤫|shushing face|quiet,shush|0|
🤔|thinking face|face,thinking|0|
🫡|saluting face|ok,salute,sunny,troops,yes|0|
🤐|zipper-mouth face|face,mouth,zipper|0|
🤨|face with raised eyebrow|distrust,skeptic|0|
😐️|neutral face|deadpan,face,meh,neutral|0|
😑|expressionless face|expressionless,face,inexpressive,meh,unexpressive|0|
😶|face without mouth|face,mouth,quiet,silent|0|
🫥|dotted line face|depressed,disappear,hide,introvert,invisible|0|
😶‍🌫️|face in clouds|absentminded,face in the fog,head in clouds|0|
😏|smirking face|face,smirk|0|
😒|unamused face|face,unamused,unhappy|0|
🙄|face with rolling eyes|eyeroll,eyes,face,rolling|0|
😬|grimacing face|face,grimace|0|
😮‍💨|face exhaling|exhale,gasp,groan,relief,whisper,whistle|0|
🤥|lying face|face,lie,pinocchio|0|
🫨|shaking face|earthquake,face,shaking,shock,vibrate|0|
😌|relieved face|face,relieved|0|
😔|pensive face|dejected,face,pensive|0|
😪|sleepy face|face,good night,sleep|0|
🤤|drooling face|drooling,face|0|
😴|sleeping face|face,good night,sleep,zzz|0|
😷|face with medical mask|cold,doctor,face,mask,sick|0|
🤒|face with thermometer|face,ill,sick,thermometer|0|
🤕|face with head-bandage|bandage,face,hurt,injury|0|
🤢|nauseated face|face,nauseated,vomit|0|
🤮|face vomiting|puke,sick,vomit|0|
🤧|sneezing face|face,gesundheit,sneeze|0|
🥵|hot face|feverish,heat stroke,hot,red-faced,sweating|0|
🥶|cold face|blue-faced,cold,freezing,frostbite,icicles|0|
🥴|woozy face|dizzy,intoxicated,tipsy,uneven eyes,wavy mouth|0|
😵|face with crossed-out eyes|crossed-out eyes,dead,face,knocked out|0|
😵‍💫|face with spiral eyes|dizzy,hypnotized,spiral,trouble,whoa|0|
🤯|exploding head|mind blown,shocked|0|
🤠|cowboy hat face|cowboy,cowgirl,face,hat|0|
🥳|partying face|celebration,hat,horn,party|0|
🥸|disguised face|disguise,face,glasses,incognito,nose|0|
😎|smiling face with sunglasses|bright,cool,face,sun,sunglasses|0|
🤓|nerd face|face,geek,nerd|0|
🧐|face with monocle|face,monocle,stuffy|0|
😕|confused face|confused,face,meh|0|
🫤|face with diagonal mouth|disappointed,meh,skeptical,unsure|0|
😟|worried face|face,worried|0|
🙁|slightly frowning face|face,frown|0|
☹️|frowning face|face,frown|0|
😮|face with open mouth|face,mouth,open,sympathy|0|
😯|hushed face|face,hushed,stunned,surprised|0|
😲|astonished face|astonished,face,shocked,totally|0|
😳|flushed face|dazed,face,flushed|0|
🥺|pleading face|begging,mercy,puppy eyes|0|
🥹|face holding back tears|angry,cry,proud,resist,sad|0|
😦|frowning face with open mouth|face,frown,mouth,open|0|
😧|anguished face|anguished,face|0|
😨|fearful face|face,fear,fearful,scared|0|
😰|anxious face with sweat|blue,cold,face,rushed,sweat|0|
😥|sad but relieved face|disappointed,face,relieved,whew|0|
😢|crying face|cry,face,sad,tear|0|
😭|loudly crying face|cry,face,sad,sob,tear|0|
😱|face screaming in fear|face,fear,munch,scared,scream|0|
😖|confounded face|confounded,face|0|
😣|persevering face|face,persevere|0|
😞|disappointed face|disappointed,face|0|
😓|downcast face with sweat|cold,face,sweat|0|
😩|weary face|face,tired,weary|0|
😫|tired face|face,tired|0|
🥱|yawning face|bored,tired,yawn|0|
😤|face with steam from nose|face,triumph,won|0|
😡|enraged face|angry,enraged,face,mad,pouting,rage|0|
😠|angry face|anger,angry,face,mad|0|
🤬|face with symbols on mouth|swearing|0|
😈|smiling face with horns|face,fairy tale,fantasy,horns,smile|0|
👿|angry face with horns|demon,devil,face,fantasy,imp|0|
💀|skull|death,face,fairy tale,monster|0|
☠️|skull and crossbones|crossbones,death,face,monster,skull|0|
💩|pile of poo|dung,face,monster,poo,poop|0|
🤡|clown face|clown,face|0|
👹|ogre|creature,face,fairy tale,fantasy,monster|0|
👺|goblin|creature,face,fairy tale,fantasy,monster|0|
👻|ghost|creature,face,fairy tale,fantasy,monster|0|
👽️|alien|creature,extraterrestrial,face,fantasy,ufo|0|
👾|alien monster|alien,creature,extraterrestrial,face,monster,ufo|0|
🤖|robot|face,monster|0|
😺|grinning cat|cat,face,grinning,mouth,open,smile|0|
😸|grinning cat with smiling eyes|cat,eye,face,grin,smile|0|
😹|cat with tears of joy|cat,face,joy,tear|0|
😻|smiling cat with heart-eyes|cat,eye,face,heart,love,smile|0|
😼|cat with wry smile|cat,face,ironic,smile,wry|0|
😽|kissing cat|cat,eye,face,kiss|0|
🙀|weary cat|cat,face,oh,surprised,weary|0|
😿|crying cat|cat,cry,face,sad,tear|0|
😾|pouting cat|cat,face,pouting|0|
🙈|see-no-evil monkey|evil,face,forbidden,monkey,see|0|
🙉|hear-no-evil monkey|evil,face,forbidden,hear,monkey|0|
🙊|speak-no-evil monkey|evil,face,forbidden,monkey,speak|0|
💌|love letter|heart,letter,love,mail|0|
💘|heart with arrow|arrow,cupid|0|
💝|heart with ribbon|ribbon,valentine|0|
💖|sparkling heart|excited,sparkle|0|
💗|growing heart|excited,growing,nervous,pulse|0|
💓|beating heart|beating,heartbeat,pulsating|0|
💞|revolving hearts|revolving|0|
💕|two hearts|love|0|
💟|heart decoration|heart|0|
❣️|heart exclamation|exclamation,mark,punctuation|0|
💔|broken heart|break,broken|0|
❤️‍🔥|heart on fire|burn,heart,love,lust,sacred heart|0|
❤️‍🩹|mending heart|healthier,improving,mending,recovering,recuperating,well|0|
❤️|red heart|heart|0|
🩷|pink heart|cute,heart,like,love,pink|0|
🧡|orange heart|orange|0|
💛|yellow heart|yellow|0|
💚|green heart|green|0|
💙|blue heart|blue|0|
🩵|light blue heart|cyan,heart,light blue,teal|0|
💜|purple heart|purple|0|
🤎|brown heart|brown,heart|0|
🖤|black heart|black,evil,wicked|0|
🩶|grey heart|gray,heart,silver,slate|0|
🤍|white heart|heart,white|0|
💋|kiss mark|kiss,lips|0|
💯|hundred points|100,full,hundred,score|0|
💢|anger symbol|angry,comic,mad|0|
💥|collision|boom,comic|0|
💫|dizzy|comic,star|0|
💦|sweat droplets|comic,splashing,sweat|0|
💨|dashing away|comic,dash,running|0|
🕳️|hole|hole|0|
💬|speech balloon|balloon,bubble,comic,dialog,speech|0|
👁️‍🗨️|eye in speech bubble|balloon,bubble,eye,speech,witness|0|
🗨️|left speech bubble|balloon,bubble,dialog,speech|0|
🗯️|right anger bubble|angry,balloon,bubble,mad|0|
💭|thought balloon|balloon,bubble,comic,thought|0|
💤|ZZZ|comic,good night,sleep,zzz|0|
👋|waving hand|hand,wave,waving|0|👋🏻,👋🏼,👋🏽,👋🏾,👋🏿
🤚|raised back of hand|backhand,raised|0|🤚🏻,🤚🏼,🤚🏽,🤚🏾,🤚🏿
🖐️|hand with fingers splayed|finger,hand,splayed|0|🖐🏻,🖐🏼,🖐🏽,🖐🏾,🖐🏿
✋|raised hand|hand,high 5,high five|0|✋🏻,✋🏼,✋🏽,✋🏾,✋🏿
🖖|vulcan salute|finger,hand,spock,vulcan|0|🖖🏻,🖖🏼,🖖🏽,🖖🏾,🖖🏿
🫱|rightwards hand|hand,right,rightward|0|🫱🏻,🫱🏼,🫱🏽,🫱🏾,🫱🏿
🫲|leftwards hand|hand,left,leftward|0|🫲🏻,🫲🏼,🫲🏽,🫲🏾,🫲🏿
🫳|palm down hand|dismiss,drop,shoo|0|🫳🏻,🫳🏼,🫳🏽,🫳🏾,🫳🏿
🫴|palm up hand|beckon,catch,come,offer|0|🫴🏻,🫴🏼,🫴🏽,🫴🏾,🫴🏿
🫷|leftwards pushing hand|high five,leftward,push,refuse,stop,wait|0|🫷🏻,🫷🏼,🫷🏽,🫷🏾,🫷🏿
🫸|rightwards pushing hand|high five,push,refuse,rightward,stop,wait|0|🫸🏻,🫸🏼,🫸🏽,🫸🏾,🫸🏿
👌|OK hand|hand,ok|0|👌🏻,👌🏼,👌🏽,👌🏾,👌🏿
🤌|pinched fingers|fingers,hand gesture,interrogation,pinched,sarcastic|0|🤌🏻,🤌🏼,🤌🏽,🤌🏾,🤌🏿
🤏|pinching hand|small amount|0|🤏🏻,🤏🏼,🤏🏽,🤏🏾,🤏🏿
✌️|victory hand|hand,v,victory|0|✌🏻,✌🏼,✌🏽,✌🏾,✌🏿
🤞|crossed fingers|cross,finger,hand,luck|0|🤞🏻,🤞🏼,🤞🏽,🤞🏾,🤞🏿
🫰|hand with index finger and thumb crossed|expensive,heart,love,money,snap|0|🫰🏻,🫰🏼,🫰🏽,🫰🏾,🫰🏿
🤟|love-you gesture|hand,ily|0|🤟🏻,🤟🏼,🤟🏽,🤟🏾,🤟🏿
🤘|sign of the horns|finger,hand,horns,rock-on|0|🤘🏻,🤘🏼,🤘🏽,🤘🏾,🤘🏿
🤙|call me hand|call,hand,hang loose,shaka|0|🤙🏻,🤙🏼,🤙🏽,🤙🏾,🤙🏿
👈️|backhand index pointing left|backhand,finger,hand,index,point|0|👈🏻,👈🏼,👈🏽,👈🏾,👈🏿
👉️|backhand index pointing right|backhand,finger,hand,index,point|0|👉🏻,👉🏼,👉🏽,👉🏾,👉🏿
👆️|backhand index pointing up|backhand,finger,hand,point,up|0|👆🏻,👆🏼,👆🏽,👆🏾,👆🏿
🖕|middle finger|finger,hand|0|🖕🏻,🖕🏼,🖕🏽,🖕🏾,🖕🏿
👇️|backhand index pointing down|backhand,down,finger,hand,point|0|👇🏻,👇🏼,👇🏽,👇🏾,👇🏿
☝️|index pointing up|finger,hand,index,point,up|0|☝🏻,☝🏼,☝🏽,☝🏾,☝🏿
🫵|index pointing at the viewer|point,you|0|🫵🏻,🫵🏼,🫵🏽,🫵🏾,🫵🏿
👍️|thumbs up|+1,hand,thumb,up|0|👍🏻,👍🏼,👍🏽,👍🏾,👍🏿
👎️|thumbs down|-1,down,hand,thumb|0|👎🏻,👎🏼,👎🏽,👎🏾,👎🏿
✊|raised fist|clenched,fist,hand,punch|0|✊🏻,✊🏼,✊🏽,✊🏾,✊🏿
👊|oncoming fist|clenched,fist,hand,punch|0|👊🏻,👊🏼,👊🏽,👊🏾,👊🏿
🤛|left-facing fist|fist,leftwards|0|🤛🏻,🤛🏼,🤛🏽,🤛🏾,🤛🏿
🤜|right-facing fist|fist,rightwards|0|🤜🏻,🤜🏼,🤜🏽,🤜🏾,🤜🏿
👏|clapping hands|clap,hand|0|👏🏻,👏🏼,👏🏽,👏🏾,👏🏿
🙌|raising hands|celebration,gesture,hand,hooray,raised|0|🙌🏻,🙌🏼,🙌🏽,🙌🏾,🙌🏿
🫶|heart hands|love|0|🫶🏻,🫶🏼,🫶🏽,🫶🏾,🫶🏿
👐|open hands|hand,open|0|👐🏻,👐🏼,👐🏽,👐🏾,👐🏿
🤲|palms up together|prayer|0|🤲🏻,🤲🏼,🤲🏽,🤲🏾,🤲🏿
🤝|handshake|agreement,hand,meeting,shake|0|🤝🏻,🤝🏼,🤝🏽,🤝🏾,🤝🏿,🫱🏻‍🫲🏼,🫱🏻‍🫲🏽,🫱🏻‍🫲🏾,🫱🏻‍🫲🏿,🫱🏼‍🫲🏻,🫱🏼‍🫲🏽,🫱🏼‍🫲🏾,🫱🏼‍🫲🏿,🫱🏽‍🫲🏻,🫱🏽‍🫲🏼,🫱🏽‍🫲🏾,🫱🏽‍🫲🏿,🫱🏾‍🫲🏻,🫱🏾‍🫲🏼,🫱🏾‍🫲🏽,🫱🏾‍🫲🏿,🫱🏿‍🫲🏻,🫱🏿‍🫲🏼,🫱🏿‍🫲🏽,🫱🏿‍🫲🏾
🙏|folded hands|ask,hand,high 5,high five,please,pray|0|🙏🏻,🙏🏼,🙏🏽,🙏🏾,🙏🏿
✍️|writing hand|hand,write|0|✍🏻,✍🏼,✍🏽,✍🏾,✍🏿
💅|nail polish|care,cosmetics,manicure,nail,polish|0|💅🏻,💅🏼,💅🏽,💅🏾,💅🏿
🤳|selfie|camera,phone|0|🤳🏻,🤳🏼,🤳🏽,🤳🏾,🤳🏿
💪|flexed biceps|biceps,comic,flex,muscle|0|💪🏻,💪🏼,💪🏽,💪🏾,💪🏿
🦾|mechanical arm|accessibility,prosthetic|0|
🦿|mechanical leg|accessibility,prosthetic|0|
🦵|leg|kick,limb|0|🦵🏻,🦵🏼,🦵🏽,🦵🏾,🦵🏿
🦶|foot|kick,stomp|0|🦶🏻,🦶🏼,🦶🏽,🦶🏾,🦶🏿
👂️|ear|body|0|👂🏻,👂🏼,👂🏽,👂🏾,👂🏿
🦻|ear with hearing aid|accessibility,hard of hearing|0|🦻🏻,🦻🏼,🦻🏽,🦻🏾,🦻🏿
👃|nose|body|0|👃🏻,👃🏼,👃🏽,👃🏾,👃🏿
🧠|brain|intelligent|0|
🫀|anatomical heart|anatomical,cardiology,heart,organ,pulse|0|
🫁|lungs|breath,exhalation,inhalation,organ,respiration|0|
🦷|tooth|dentist|0|
🦴|bone|skeleton|0|
👀|eyes|eye,face|0|
👁️|eye|body|0|
👅|tongue|body|0|
👄|mouth|lips|0|
🫦|biting lip|anxious,fear,flirting,nervous,uncomfortable,worried|0|
👶|baby|young|0|👶🏻,👶🏼,👶🏽,👶🏾,👶🏿
🧒|child|gender-neutral,unspecified gender,young|0|🧒🏻,🧒🏼,🧒🏽,🧒🏾,🧒🏿
👦|boy|young|0|👦🏻,👦🏼,👦🏽,👦🏾,👦🏿
👧|girl|virgo,young,zodiac|0|👧🏻,👧🏼,👧🏽,👧🏾,👧🏿
🧑|person|adult,gender-neutral,unspecified gender|0|🧑🏻,🧑🏼,🧑🏽,🧑🏾,🧑🏿
👱|person: blond hair|blond,blond-haired person,hair|0|👱🏻,👱🏼,👱🏽,👱🏾,👱🏿
👨|man|adult|0|👨🏻,👨🏼,👨🏽,👨🏾,👨🏿
🧔|person: beard|beard,person|0|🧔🏻,🧔🏼,🧔🏽,🧔🏾,🧔🏿
🧔‍♂️|man: beard|beard,man|0|🧔🏻‍♂️,🧔🏼‍♂️,🧔🏽‍♂️,🧔🏾‍♂️,🧔🏿‍♂️
🧔‍♀️|woman: beard|beard,woman|0|🧔🏻‍♀️,🧔🏼‍♀️,🧔🏽‍♀️,🧔🏾‍♀️,🧔🏿‍♀️
👨‍🦰|man: red hair|adult,man,red hair|0|👨🏻‍🦰,👨🏼‍🦰,👨🏽‍🦰,👨🏾‍🦰,👨🏿‍🦰
👨‍🦱|man: curly hair|adult,curly hair,man|0|👨🏻‍🦱,👨🏼‍🦱,👨🏽‍🦱,👨🏾‍🦱,👨🏿‍🦱
👨‍🦳|man: white hair|adult,man,white hair|0|👨🏻‍🦳,👨🏼‍🦳,👨🏽‍🦳,👨🏾‍🦳,👨🏿‍🦳
👨‍🦲|man: bald|adult,bald,man|0|👨🏻‍🦲,👨🏼‍🦲,👨🏽‍🦲,👨🏾‍🦲,👨🏿‍🦲
👩|woman|adult|0|👩🏻,👩🏼,👩🏽,👩🏾,👩🏿
👩‍🦰|woman: red hair|adult,red hair,woman|0|👩🏻‍🦰,👩🏼‍🦰,👩🏽‍🦰,👩🏾‍🦰,👩🏿‍🦰
🧑‍🦰|person: red hair|adult,gender-neutral,person,red hair,unspecified gender|0|🧑🏻‍🦰,🧑🏼‍🦰,🧑🏽‍🦰,🧑🏾‍🦰,🧑🏿‍🦰
👩‍🦱|woman: curly hair|adult,curly hair,woman|0|👩🏻‍🦱,👩🏼‍🦱,👩🏽‍🦱,👩🏾‍🦱,👩🏿‍🦱
🧑‍🦱|person: curly hair|adult,curly hair,gender-neutral,person,unspecified gender|0|🧑🏻‍🦱,🧑🏼‍🦱,🧑🏽‍🦱,🧑🏾‍🦱,🧑🏿‍🦱
👩‍🦳|woman: white hair|adult,white hair,woman|0|👩🏻‍🦳,👩🏼‍🦳,👩🏽‍🦳,👩🏾‍🦳,👩🏿‍🦳
🧑‍🦳|person: white hair|adult,gender-neutral,person,unspecified gender,white hair|0|🧑🏻‍🦳,🧑🏼‍🦳,🧑🏽‍🦳,🧑🏾‍🦳,🧑🏿‍🦳
👩‍🦲|woman: bald|adult,bald,woman|0|👩🏻‍🦲,👩🏼‍🦲,👩🏽‍🦲,👩🏾‍🦲,👩🏿‍🦲
🧑‍🦲|person: bald|adult,bald,gender-neutral,person,unspecified gender|0|🧑🏻‍🦲,🧑🏼‍🦲,🧑🏽‍🦲,🧑🏾‍🦲,🧑🏿‍🦲
👱‍♀️|woman: blond hair|blond-haired woman,blonde,hair,woman|0|👱🏻‍♀️,👱🏼‍♀️,👱🏽‍♀️,👱🏾‍♀️,👱🏿‍♀️
👱‍♂️|man: blond hair|blond,blond-haired man,hair,man|0|👱🏻‍♂️,👱🏼‍♂️,👱🏽‍♂️,👱🏾‍♂️,👱🏿‍♂️
🧓|older person|adult,gender-neutral,old,unspecified gender|0|🧓🏻,🧓🏼,🧓🏽,🧓🏾,🧓🏿
👴|old man|adult,man,old|0|👴🏻,👴🏼,👴🏽,👴🏾,👴🏿
👵|old woman|adult,old,woman|0|👵🏻,👵🏼,👵🏽,👵🏾,👵🏿
🙍|person frowning|frown,gesture|0|🙍🏻,🙍🏼,🙍🏽,🙍🏾,🙍🏿
🙍‍♂️|man frowning|frowning,gesture,man|0|🙍🏻‍♂️,🙍🏼‍♂️,🙍🏽‍♂️,🙍🏾‍♂️,🙍🏿‍♂️
🙍‍♀️|woman frowning|frowning,gesture,woman|0|🙍🏻‍♀️,🙍🏼‍♀️,🙍🏽‍♀️,🙍🏾‍♀️,🙍🏿‍♀️
🙎|person pouting|gesture,pouting|0|🙎🏻,🙎🏼,🙎🏽,🙎🏾,🙎🏿
🙎‍♂️|man pouting|gesture,man,pouting|0|🙎🏻‍♂️,🙎🏼‍♂️,🙎🏽‍♂️,🙎🏾‍♂️,🙎🏿‍♂️
🙎‍♀️|woman pouting|gesture,pouting,woman|0|🙎🏻‍♀️,🙎🏼‍♀️,🙎🏽‍♀️,🙎🏾‍♀️,🙎🏿‍♀️
🙅|person gesturing NO|forbidden,gesture,hand,person gesturing no,prohibited|0|🙅🏻,🙅🏼,🙅🏽,🙅🏾,🙅🏿
🙅‍♂️|man gesturing NO|forbidden,gesture,hand,man,man gesturing no,prohibited|0|🙅🏻‍♂️,🙅🏼‍♂️,🙅🏽‍♂️,🙅🏾‍♂️,🙅🏿‍♂️
🙅‍♀️|woman gesturing NO|forbidden,gesture,hand,prohibited,woman,woman gesturing no|0|🙅🏻‍♀️,🙅🏼‍♀️,🙅🏽‍♀️,🙅🏾‍♀️,🙅🏿‍♀️
🙆|person gesturing OK|gesture,hand,ok,person gesturing ok|0|🙆🏻,🙆🏼,🙆🏽,🙆🏾,🙆🏿
🙆‍♂️|man gesturing OK|gesture,hand,man,man gesturing ok,ok|0|🙆🏻‍♂️,🙆🏼‍♂️,🙆🏽‍♂️,🙆🏾‍♂️,🙆🏿‍♂️
🙆‍♀️|woman gesturing OK|gesture,hand,ok,woman,woman gesturing ok|0|🙆🏻‍♀️,🙆🏼‍♀️,🙆🏽‍♀️,🙆🏾‍♀️,🙆🏿‍♀️
💁|person tipping hand|hand,help,information,sassy,tipping|0|💁🏻,💁🏼,💁🏽,💁🏾,💁🏿
💁‍♂️|man tipping hand|man,sassy,tipping hand|0|💁🏻‍♂️,💁🏼‍♂️,💁🏽‍♂️,💁🏾‍♂️,💁🏿‍♂️
💁‍♀️|woman tipping hand|sassy,tipping hand,woman|0|💁🏻‍♀️,💁🏼‍♀️,💁🏽‍♀️,💁🏾‍♀️,💁🏿‍♀️
🙋|person raising hand|gesture,hand,happy,raised|0|🙋🏻,🙋🏼,🙋🏽,🙋🏾,🙋🏿
🙋‍♂️|man raising hand|gesture,man,raising hand|0|🙋🏻‍♂️,🙋🏼‍♂️,🙋🏽‍♂️,🙋🏾‍♂️,🙋🏿‍♂️
🙋‍♀️|woman raising hand|gesture,raising hand,woman|0|🙋🏻‍♀️,🙋🏼‍♀️,🙋🏽‍♀️,🙋🏾‍♀️,🙋🏿‍♀️
🧏|deaf person|accessibility,deaf,ear,hear|0|🧏🏻,🧏🏼,🧏🏽,🧏🏾,🧏🏿
🧏‍♂️|deaf man|deaf,man|0|🧏🏻‍♂️,🧏🏼‍♂️,🧏🏽‍♂️,🧏🏾‍♂️,🧏🏿‍♂️
🧏‍♀️|deaf woman|deaf,woman|0|🧏🏻‍♀️,🧏🏼‍♀️,🧏🏽‍♀️,🧏🏾‍♀️,🧏🏿‍♀️
🙇|person bowing|apology,bow,gesture,sorry|0|🙇🏻,🙇🏼,🙇🏽,🙇🏾,🙇🏿
🙇‍♂️|man bowing|apology,bowing,favor,gesture,man,sorry|0|🙇🏻‍♂️,🙇🏼‍♂️,🙇🏽‍♂️,🙇🏾‍♂️,🙇🏿‍♂️
🙇‍♀️|woman bowing|apology,bowing,favor,gesture,sorry,woman|0|🙇🏻‍♀️,🙇🏼‍♀️,🙇🏽‍♀️,🙇🏾‍♀️,🙇🏿‍♀️
🤦|person facepalming|disbelief,exasperation,face,palm|0|🤦🏻,🤦🏼,🤦🏽,🤦🏾,🤦🏿
🤦‍♂️|man facepalming|disbelief,exasperation,facepalm,man|0|🤦🏻‍♂️,🤦🏼‍♂️,🤦🏽‍♂️,🤦🏾‍♂️,🤦🏿‍♂️
🤦‍♀️|woman facepalming|disbelief,exasperation,facepalm,woman|0|🤦🏻‍♀️,🤦🏼‍♀️,🤦🏽‍♀️,🤦🏾‍♀️,🤦🏿‍♀️
🤷|person shrugging|doubt,ignorance,indifference,shrug|0|🤷🏻,🤷🏼,🤷🏽,🤷🏾,🤷🏿
🤷‍♂️|man shrugging|doubt,ignorance,indifference,man,shrug|0|🤷🏻‍♂️,🤷🏼‍♂️,🤷🏽‍♂️,🤷🏾‍♂️,🤷🏿‍♂️
🤷‍♀️|woman shrugging|doubt,ignorance,indifference,shrug,woman|0|🤷🏻‍♀️,🤷🏼‍♀️,🤷🏽‍♀️,🤷🏾‍♀️,🤷🏿‍♀️
🧑‍⚕️|health worker|doctor,healthcare,nurse,therapist|0|🧑🏻‍⚕️,🧑🏼‍⚕️,🧑🏽‍⚕️,🧑🏾‍⚕️,🧑🏿‍⚕️
👨‍⚕️|man health worker|doctor,healthcare,man,nurse,therapist|0|👨🏻‍⚕️,👨🏼‍⚕️,👨🏽‍⚕️,👨🏾‍⚕️,👨🏿‍⚕️
👩‍⚕️|woman health worker|doctor,healthcare,nurse,therapist,woman|0|👩🏻‍⚕️,👩🏼‍⚕️,👩🏽‍⚕️,👩🏾‍⚕️,👩🏿‍⚕️
🧑‍🎓|student|graduate|0|🧑🏻‍🎓,🧑🏼‍🎓,🧑🏽‍🎓,🧑🏾‍🎓,🧑🏿‍🎓
👨‍🎓|man student|graduate,man,student|0|👨🏻‍🎓,👨🏼‍🎓,👨🏽‍🎓,👨🏾‍🎓,👨🏿‍🎓
👩‍🎓|woman student|graduate,student,woman|0|👩🏻‍🎓,👩🏼‍🎓,👩🏽‍🎓,👩🏾‍🎓,👩🏿‍🎓
🧑‍🏫|teacher|instructor,professor|0|🧑🏻‍🏫,🧑🏼‍🏫,🧑🏽‍🏫,🧑🏾‍🏫,🧑🏿‍🏫
👨‍🏫|man teacher|instructor,man,professor,teacher|0|👨🏻‍🏫,👨🏼‍🏫,👨🏽‍🏫,👨🏾‍🏫,👨🏿‍🏫
👩‍🏫|woman teacher|instructor,professor,teacher,woman|0|👩🏻‍🏫,👩🏼‍🏫,👩🏽‍🏫,👩🏾‍🏫,👩🏿‍🏫
🧑‍⚖️|judge|justice,scales|0|🧑🏻‍⚖️,🧑🏼‍⚖️,🧑🏽‍⚖️,🧑🏾‍⚖️,🧑🏿‍⚖️
👨‍⚖️|man judge|judge,justice,man,scales|0|👨🏻‍⚖️,👨🏼‍⚖️,👨🏽‍⚖️,👨🏾‍⚖️,👨🏿‍⚖️
👩‍⚖️|woman judge|judge,justice,scales,woman|0|👩🏻‍⚖️,👩🏼‍⚖️,👩🏽‍⚖️,👩🏾‍⚖️,👩🏿‍⚖️
🧑‍🌾|farmer|gardener,rancher|0|🧑🏻‍🌾,🧑🏼‍🌾,🧑🏽‍🌾,🧑🏾‍🌾,🧑🏿‍🌾
👨‍🌾|man farmer|farmer,gardener,man,rancher|0|👨🏻‍🌾,👨🏼‍🌾,👨🏽‍🌾,👨🏾‍🌾,👨🏿‍🌾
👩‍🌾|woman farmer|farmer,gardener,rancher,woman|0|👩🏻‍🌾,👩🏼‍🌾,👩🏽‍🌾,👩🏾‍🌾,👩🏿‍🌾
🧑‍🍳|cook|chef|0|🧑🏻‍🍳,🧑🏼‍🍳,🧑🏽‍🍳,🧑🏾‍🍳,🧑🏿‍🍳
👨‍🍳|man cook|chef,cook,man|0|👨🏻‍🍳,👨🏼‍🍳,👨🏽‍🍳,👨🏾‍🍳,👨🏿‍🍳
👩‍🍳|woman cook|chef,cook,woman|0|👩🏻‍🍳,👩🏼‍🍳,👩🏽‍🍳,👩🏾‍🍳,👩🏿‍🍳
🧑‍🔧|mechanic|electrician,plumber,tradesperson|0|🧑🏻‍🔧,🧑🏼‍🔧,🧑🏽‍🔧,🧑🏾‍🔧,🧑🏿‍🔧
👨‍🔧|man mechanic|electrician,man,mechanic,plumber,tradesperson|0|👨🏻‍🔧,👨🏼‍🔧,👨🏽‍🔧,👨🏾‍🔧,👨🏿‍🔧
👩‍🔧|woman mechanic|electrician,mechanic,plumber,tradesperson,woman|0|👩🏻‍🔧,👩🏼‍🔧,👩🏽‍🔧,👩🏾‍🔧,👩🏿‍🔧
🧑‍🏭|factory worker|assembly,factory,industrial,worker|0|🧑🏻‍🏭,🧑🏼‍🏭,🧑🏽‍🏭,🧑🏾‍🏭,🧑🏿‍🏭
👨‍🏭|man factory worker|assembly,factory,industrial,man,worker|0|👨🏻‍🏭,👨🏼‍🏭,👨🏽‍🏭,👨🏾‍🏭,👨🏿‍🏭
👩‍🏭|woman factory worker|assembly,factory,industrial,woman,worker|0|👩🏻‍🏭,👩🏼‍🏭,👩🏽‍🏭,👩🏾‍🏭,👩🏿‍🏭
🧑‍💼|office worker|architect,business,manager,white-collar|0|🧑🏻‍💼,🧑🏼‍💼,🧑🏽‍💼,🧑🏾‍💼,🧑🏿‍💼
👨‍💼|man office worker|architect,business,man,manager,white-collar|0|👨🏻‍💼,👨🏼‍💼,👨🏽‍💼,👨🏾‍💼,👨🏿‍💼
👩‍💼|woman office worker|architect,business,manager,white-collar,woman|0|👩🏻‍💼,👩🏼‍💼,👩🏽‍💼,👩🏾‍💼,👩🏿‍💼
🧑‍🔬|scientist|biologist,chemist,engineer,physicist|0|🧑🏻‍🔬,🧑🏼‍🔬,🧑🏽‍🔬,🧑🏾‍🔬,🧑🏿‍🔬
👨‍🔬|man scientist|biologist,chemist,engineer,man,physicist,scientist|0|👨🏻‍🔬,👨🏼‍🔬,👨🏽‍🔬,👨🏾‍🔬,👨🏿‍🔬
👩‍🔬|woman scientist|biologist,chemist,engineer,physicist,scientist,woman|0|👩🏻‍🔬,👩🏼‍🔬,👩🏽‍🔬,👩🏾‍🔬,👩🏿‍🔬
🧑‍💻|technologist|coder,developer,inventor,software|0|🧑🏻‍💻,🧑🏼‍💻,🧑🏽‍💻,🧑🏾‍💻,🧑🏿‍💻
👨‍💻|man technologist|coder,developer,inventor,man,software,technologist|0|👨🏻‍💻,👨🏼‍💻,👨🏽‍💻,👨🏾‍💻,👨🏿‍💻
👩‍💻|woman technologist|coder,developer,inventor,software,technologist,woman|0|👩🏻‍💻,👩🏼‍💻,👩🏽‍💻,👩🏾‍💻,👩🏿‍💻
🧑‍🎤|singer|actor,entertainer,rock,star|0|🧑🏻‍🎤,🧑🏼‍🎤,🧑🏽‍🎤,🧑🏾‍🎤,🧑🏿‍🎤
👨‍🎤|man singer|actor,entertainer,man,rock,singer,star|0|👨🏻‍🎤,👨🏼‍🎤,👨🏽‍🎤,👨🏾‍🎤,👨🏿‍🎤
👩‍🎤|woman singer|actor,entertainer,rock,singer,star,woman|0|👩🏻‍🎤,👩🏼‍🎤,👩🏽‍🎤,👩🏾‍🎤,👩🏿‍🎤
🧑‍🎨|artist|palette|0|🧑🏻‍🎨,🧑🏼‍🎨,🧑🏽‍🎨,🧑🏾‍🎨,🧑🏿‍🎨
👨‍🎨|man artist|artist,man,palette|0|👨🏻‍🎨,👨🏼‍🎨,👨🏽‍🎨,👨🏾‍🎨,👨🏿‍🎨
👩‍🎨|woman artist|artist,palette,woman|0|👩🏻‍🎨,👩🏼‍🎨,👩🏽‍🎨,👩🏾‍🎨,👩🏿‍🎨
🧑‍✈️|pilot|plane|0|🧑🏻‍✈️,🧑🏼‍✈️,🧑🏽‍✈️,🧑🏾‍✈️,🧑🏿‍✈️
👨‍✈️|man pilot|man,pilot,plane|0|👨🏻‍✈️,👨🏼‍✈️,👨🏽‍✈️,👨🏾‍✈️,👨🏿‍✈️
👩‍✈️|woman pilot|pilot,plane,woman|0|👩🏻‍✈️,👩🏼‍✈️,👩🏽‍✈️,👩🏾‍✈️,👩🏿‍✈️
🧑‍🚀|astronaut|rocket|0|🧑🏻‍🚀,🧑🏼‍🚀,🧑🏽‍🚀,🧑🏾‍🚀,🧑🏿‍🚀
👨‍🚀|man astronaut|astronaut,man,rocket|0|👨🏻‍🚀,👨🏼‍🚀,👨🏽‍🚀,👨🏾‍🚀,👨🏿‍🚀
👩‍🚀|woman astronaut|astronaut,rocket,woman|0|👩🏻‍🚀,👩🏼‍🚀,👩🏽‍🚀,👩🏾‍🚀,👩🏿‍🚀
🧑‍🚒|firefighter|firetruck|0|🧑🏻‍🚒,🧑🏼‍🚒,🧑🏽‍🚒,🧑🏾‍🚒,🧑🏿‍🚒
👨‍🚒|man firefighter|firefighter,firetruck,man|0|👨🏻‍🚒,👨🏼‍🚒,👨🏽‍🚒,👨🏾‍🚒,👨🏿‍🚒
👩‍🚒|woman firefighter|firefighter,firetruck,woman|0|👩🏻‍🚒,👩🏼‍🚒,👩🏽‍🚒,👩🏾‍🚒,👩🏿‍🚒
👮|police officer|cop,officer,police|0|👮🏻,👮🏼,👮🏽,👮🏾,👮🏿
👮‍♂️|man police officer|cop,man,officer,police|0|👮🏻‍♂️,👮🏼‍♂️,👮🏽‍♂️,👮🏾‍♂️,👮🏿‍♂️
👮‍♀️|woman police officer|cop,officer,police,woman|0|👮🏻‍♀️,👮🏼‍♀️,👮🏽‍♀️,👮🏾‍♀️,👮🏿‍♀️
🕵️|detective|sleuth,spy|0|🕵🏻,🕵🏼,🕵🏽,🕵🏾,🕵🏿
🕵️‍♂️|man detective|detective,man,sleuth,spy|0|🕵🏻‍♂️,🕵🏼‍♂️,🕵🏽‍♂️,🕵🏾‍♂️,🕵🏿‍♂️
🕵️‍♀️|woman detective|detective,sleuth,spy,woman|0|🕵🏻‍♀️,🕵🏼‍♀️,🕵🏽‍♀️,🕵🏾‍♀️,🕵🏿‍♀️
💂|guard|guard|0|💂🏻,💂🏼,💂🏽,💂🏾,💂🏿
💂‍♂️|man guard|guard,man|0|💂🏻‍♂️,💂🏼‍♂️,💂🏽‍♂️,💂🏾‍♂️,💂🏿‍♂️
💂‍♀️|woman guard|guard,woman|0|💂🏻‍♀️,💂🏼‍♀️,💂🏽‍♀️,💂🏾‍♀️,💂🏿‍♀️
🥷|ninja|fighter,hidden,stealth|0|🥷🏻,🥷🏼,🥷🏽,🥷🏾,🥷🏿
👷|construction worker|construction,hat,worker|0|👷🏻,👷🏼,👷🏽,👷🏾,👷🏿
👷‍♂️|man construction worker|construction,man,worker|0|👷🏻‍♂️,👷🏼‍♂️,👷🏽‍♂️,👷🏾‍♂️,👷🏿‍♂️
👷‍♀️|woman construction worker|construction,woman,worker|0|👷🏻‍♀️,👷🏼‍♀️,👷🏽‍♀️,👷🏾‍♀️,👷🏿‍♀️
🫅|person with crown|monarch,noble,regal,royalty|0|🫅🏻,🫅🏼,🫅🏽,🫅🏾,🫅🏿
🤴|prince|prince|0|🤴🏻,🤴🏼,🤴🏽,🤴🏾,🤴🏿
👸|princess|fairy tale,fantasy|0|👸🏻,👸🏼,👸🏽,👸🏾,👸🏿
👳|person wearing turban|turban|0|👳🏻,👳🏼,👳🏽,👳🏾,👳🏿
👳‍♂️|man wearing turban|man,turban|0|👳🏻‍♂️,👳🏼‍♂️,👳🏽‍♂️,👳🏾‍♂️,👳🏿‍♂️
👳‍♀️|woman wearing turban|turban,woman|0|👳🏻‍♀️,👳🏼‍♀️,👳🏽‍♀️,👳🏾‍♀️,👳🏿‍♀️
👲|person with skullcap|cap,gua pi mao,hat,person,skullcap|0|👲🏻,👲🏼,👲🏽,👲🏾,👲🏿
🧕|woman with headscarf|headscarf,hijab,mantilla,tichel|0|🧕🏻,🧕🏼,🧕🏽,🧕🏾,🧕🏿
🤵|person in tuxedo|groom,person,tuxedo|0|🤵🏻,🤵🏼,🤵🏽,🤵🏾,🤵🏿
🤵‍♂️|man in tuxedo|man,tuxedo|0|🤵🏻‍♂️,🤵🏼‍♂️,🤵🏽‍♂️,🤵🏾‍♂️,🤵🏿‍♂️
🤵‍♀️|woman in tuxedo|tuxedo,woman|0|🤵🏻‍♀️,🤵🏼‍♀️,🤵🏽‍♀️,🤵🏾‍♀️,🤵🏿‍♀️
👰|person with veil|bride,person,veil,wedding|0|👰🏻,👰🏼,👰🏽,👰🏾,👰🏿
👰‍♂️|man with veil|man,veil|0|👰🏻‍♂️,👰🏼‍♂️,👰🏽‍♂️,👰🏾‍♂️,👰🏿‍♂️
👰‍♀️|woman with veil|veil,woman|0|👰🏻‍♀️,👰🏼‍♀️,👰🏽‍♀️,👰🏾‍♀️,👰🏿‍♀️
🤰|pregnant woman|pregnant,woman|0|🤰🏻,🤰🏼,🤰🏽,🤰🏾,🤰🏿
🫃|pregnant man|belly,bloated,full,pregnant|0|🫃🏻,🫃🏼,🫃🏽,🫃🏾,🫃🏿
🫄|pregnant person|belly,bloated,full,pregnant|0|🫄🏻,🫄🏼,🫄🏽,🫄🏾,🫄🏿
🤱|breast-feeding|baby,breast,nursing|0|🤱🏻,🤱🏼,🤱🏽,🤱🏾,🤱🏿
👩‍🍼|woman feeding baby|baby,feeding,nursing,woman|0|👩🏻‍🍼,👩🏼‍🍼,👩🏽‍🍼,👩🏾‍🍼,👩🏿‍🍼
👨‍🍼|man feeding baby|baby,feeding,man,nursing|0|👨🏻‍🍼,👨🏼‍🍼,👨🏽‍🍼,👨🏾‍🍼,👨🏿‍🍼
🧑‍🍼|person feeding baby|baby,feeding,nursing,person|0|🧑🏻‍🍼,🧑🏼‍🍼,🧑🏽‍🍼,🧑🏾‍🍼,🧑🏿‍🍼
👼|baby angel|angel,baby,face,fairy tale,fantasy|0|👼🏻,👼🏼,👼🏽,👼🏾,👼🏿
🎅|Santa Claus|celebration,christmas,claus,father,santa,santa claus|0|🎅🏻,🎅🏼,🎅🏽,🎅🏾,🎅🏿
🤶|Mrs. Claus|celebration,christmas,claus,mother,mrs.,mrs. claus|0|🤶🏻,🤶🏼,🤶🏽,🤶🏾,🤶🏿
🧑‍🎄|mx claus|claus  christmas|0|🧑🏻‍🎄,🧑🏼‍🎄,🧑🏽‍🎄,🧑🏾‍🎄,🧑🏿‍🎄
🦸|superhero|good,hero,heroine,superpower|0|🦸🏻,🦸🏼,🦸🏽,🦸🏾,🦸🏿
🦸‍♂️|man superhero|good,hero,man,superpower|0|🦸🏻‍♂️,🦸🏼‍♂️,🦸🏽‍♂️,🦸🏾‍♂️,🦸🏿‍♂️
🦸‍♀️|woman superhero|good,hero,heroine,superpower,woman|0|🦸🏻‍♀️,🦸🏼‍♀️,🦸🏽‍♀️,🦸🏾‍♀️,🦸🏿‍♀️
🦹|supervillain|criminal,evil,superpower,villain|0|🦹🏻,🦹🏼,🦹🏽,🦹🏾,🦹🏿
🦹‍♂️|man supervillain|criminal,evil,man,superpower,villain|0|🦹🏻‍♂️,🦹🏼‍♂️,🦹🏽‍♂️,🦹🏾‍♂️,🦹🏿‍♂️
🦹‍♀️|woman supervillain|criminal,evil,superpower,villain,woman|0|🦹🏻‍♀️,🦹🏼‍♀️,🦹🏽‍♀️,🦹🏾‍♀️,🦹🏿‍♀️
🧙|mage|sorcerer,sorceress,witch,wizard|0|🧙🏻,🧙🏼,🧙🏽,🧙🏾,🧙🏿
🧙‍♂️|man mage|sorcerer,wizard|0|🧙🏻‍♂️,🧙🏼‍♂️,🧙🏽‍♂️,🧙🏾‍♂️,🧙🏿‍♂️
🧙‍♀️|woman mage|sorceress,witch|0|🧙🏻‍♀️,🧙🏼‍♀️,🧙🏽‍♀️,🧙🏾‍♀️,🧙🏿‍♀️
🧚|fairy|oberon,puck,titania|0|🧚🏻,🧚🏼,🧚🏽,🧚🏾,🧚🏿
🧚‍♂️|man fairy|oberon,puck|0|🧚🏻‍♂️,🧚🏼‍♂️,🧚🏽‍♂️,🧚🏾‍♂️,🧚🏿‍♂️
🧚‍♀️|woman fairy|titania|0|🧚🏻‍♀️,🧚🏼‍♀️,🧚🏽‍♀️,🧚🏾‍♀️,🧚🏿‍♀️
🧛|vampire|dracula,undead|0|🧛🏻,🧛🏼,🧛🏽,🧛🏾,🧛🏿
🧛‍♂️|man vampire|dracula,undead|0|🧛🏻‍♂️,🧛🏼‍♂️,🧛🏽‍♂️,🧛🏾‍♂️,🧛🏿‍♂️
🧛‍♀️|woman vampire|undead|0|🧛🏻‍♀️,🧛🏼‍♀️,🧛🏽‍♀️,🧛🏾‍♀️,🧛🏿‍♀️
🧜|merperson|mermaid,merman,merwoman|0|🧜🏻,🧜🏼,🧜🏽,🧜🏾,🧜🏿
🧜‍♂️|merman|triton|0|🧜🏻‍♂️,🧜🏼‍♂️,🧜🏽‍♂️,🧜🏾‍♂️,🧜🏿‍♂️
🧜‍♀️|mermaid|merwoman|0|🧜🏻‍♀️,🧜🏼‍♀️,🧜🏽‍♀️,🧜🏾‍♀️,🧜🏿‍♀️
🧝|elf|magical|0|🧝🏻,🧝🏼,🧝🏽,🧝🏾,🧝🏿
🧝‍♂️|man elf|magical|0|🧝🏻‍♂️,🧝🏼‍♂️,🧝🏽‍♂️,🧝🏾‍♂️,🧝🏿‍♂️
🧝‍♀️|woman elf|magical|0|🧝🏻‍♀️,🧝🏼‍♀️,🧝🏽‍♀️,🧝🏾‍♀️,🧝🏿‍♀️
🧞|genie|djinn|0|
🧞‍♂️|man genie|djinn|0|
🧞‍♀️|woman genie|djinn|0|
🧟|zombie|undead,walking dead|0|
🧟‍♂️|man zombie|undead,walking dead|0|
🧟‍♀️|woman zombie|undead,walking dead|0|
🧌|troll|fairy tale,fantasy,monster|0|
💆|person getting massage|face,massage,salon|0|💆🏻,💆🏼,💆🏽,💆🏾,💆🏿
💆‍♂️|man getting massage|face,man,massage|0|💆🏻‍♂️,💆🏼‍♂️,💆🏽‍♂️,💆🏾‍♂️,💆🏿‍♂️
💆‍♀️|woman getting massage|face,massage,woman|0|💆🏻‍♀️,💆🏼‍♀️,💆🏽‍♀️,💆🏾‍♀️,💆🏿‍♀️
💇|person getting haircut|barber,beauty,haircut,parlor|0|💇🏻,💇🏼,💇🏽,💇🏾,💇🏿
💇‍♂️|man getting haircut|haircut,man|0|💇🏻‍♂️,💇🏼‍♂️,💇🏽‍♂️,💇🏾‍♂️,💇🏿‍♂️
💇‍♀️|woman getting haircut|haircut,woman|0|💇🏻‍♀️,💇🏼‍♀️,💇🏽‍♀️,💇🏾‍♀️,💇🏿‍♀️
🚶|person walking|hike,walk,walking|0|🚶🏻,🚶🏼,🚶🏽,🚶🏾,🚶🏿
🚶‍♂️|man walking|hike,man,walk|0|🚶🏻‍♂️,🚶🏼‍♂️,🚶🏽‍♂️,🚶🏾‍♂️,🚶🏿‍♂️
🚶‍♀️|woman walking|hike,walk,woman|0|🚶🏻‍♀️,🚶🏼‍♀️,🚶🏽‍♀️,🚶🏾‍♀️,🚶🏿‍♀️
🧍|person standing|stand,standing|0|🧍🏻,🧍🏼,🧍🏽,🧍🏾,🧍🏿
🧍‍♂️|man standing|man,standing|0|🧍🏻‍♂️,🧍🏼‍♂️,🧍🏽‍♂️,🧍🏾‍♂️,🧍🏿‍♂️
🧍‍♀️|woman standing|standing,woman|0|🧍🏻‍♀️,🧍🏼‍♀️,🧍🏽‍♀️,🧍🏾‍♀️,🧍🏿‍♀️
🧎|person kneeling|kneel,kneeling|0|🧎🏻,🧎🏼,🧎🏽,🧎🏾,🧎🏿
🧎‍♂️|man kneeling|kneeling,man|0|🧎🏻‍♂️,🧎🏼‍♂️,🧎🏽‍♂️,🧎🏾‍♂️,🧎🏿‍♂️
🧎‍♀️|woman kneeling|kneeling,woman|0|🧎🏻‍♀️,🧎🏼‍♀️,🧎🏽‍♀️,🧎🏾‍♀️,🧎🏿‍♀️
🧑‍🦯|person with white cane|accessibility,blind|0|🧑🏻‍🦯,🧑🏼‍🦯,🧑🏽‍🦯,🧑🏾‍🦯,🧑🏿‍🦯
👨‍🦯|man with white cane|accessibility,blind,man|0|👨🏻‍🦯,👨🏼‍🦯,👨🏽‍🦯,👨🏾‍🦯,👨🏿‍🦯
👩‍🦯|woman with white cane|accessibility,blind,woman|0|👩🏻‍🦯,👩🏼‍🦯,👩🏽‍🦯,👩🏾‍🦯,👩🏿‍🦯
🧑‍🦼|person in motorized wheelchair|accessibility,wheelchair|0|🧑🏻‍🦼,🧑🏼‍🦼,🧑🏽‍🦼,🧑🏾‍🦼,🧑🏿‍🦼
👨‍🦼|man in motorized wheelchair|accessibility,man,wheelchair|0|👨🏻‍🦼,👨🏼‍🦼,👨🏽‍🦼,👨🏾‍🦼,👨🏿‍🦼
👩‍🦼|woman in motorized wheelchair|accessibility,wheelchair,woman|0|👩🏻‍🦼,👩🏼‍🦼,👩🏽‍🦼,👩🏾‍🦼,👩🏿‍🦼
🧑‍🦽|person in manual wheelchair|accessibility,wheelchair|0|🧑🏻‍🦽,🧑🏼‍🦽,🧑🏽‍🦽,🧑🏾‍🦽,🧑🏿‍🦽
👨‍🦽|man in manual wheelchair|accessibility,man,wheelchair|0|👨🏻‍🦽,👨🏼‍🦽,👨🏽‍🦽,👨🏾‍🦽,👨🏿‍🦽
👩‍🦽|woman in manual wheelchair|accessibility,wheelchair,woman|0|👩🏻‍🦽,👩🏼‍🦽,👩🏽‍🦽,👩🏾‍🦽,👩🏿‍🦽
🏃|person running|marathon,running|0|🏃🏻,🏃🏼,🏃🏽,🏃🏾,🏃🏿
🏃‍♂️|man running|man,marathon,racing,running|0|🏃🏻‍♂️,🏃🏼‍♂️,🏃🏽‍♂️,🏃🏾‍♂️,🏃🏿‍♂️
🏃‍♀️|woman running|marathon,racing,running,woman|0|🏃🏻‍♀️,🏃🏼‍♀️,🏃🏽‍♀️,🏃🏾‍♀️,🏃🏿‍♀️
💃|woman dancing|dance,dancing,woman|0|💃🏻,💃🏼,💃🏽,💃🏾,💃🏿
🕺|man dancing|dance,dancing,man|0|🕺🏻,🕺🏼,🕺🏽,🕺🏾,🕺🏿
🕴️|person in suit levitating|business,person,suit|0|🕴🏻,🕴🏼,🕴🏽,🕴🏾,🕴🏿
👯|people with bunny ears|bunny ear,dancer,partying|0|
👯‍♂️|men with bunny ears|bunny ear,dancer,men,partying|0|
👯‍♀️|women with bunny ears|bunny ear,dancer,partying,women|0|
🧖|person in steamy room|sauna,steam room|0|🧖🏻,🧖🏼,🧖🏽,🧖🏾,🧖🏿
🧖‍♂️|man in steamy room|sauna,steam room|0|🧖🏻‍♂️,🧖🏼‍♂️,🧖🏽‍♂️,🧖🏾‍♂️,🧖🏿‍♂️
🧖‍♀️|woman in steamy room|sauna,steam room|0|🧖🏻‍♀️,🧖🏼‍♀️,🧖🏽‍♀️,🧖🏾‍♀️,🧖🏿‍♀️
🧗|person climbing|climber|0|🧗🏻,🧗🏼,🧗🏽,🧗🏾,🧗🏿
🧗‍♂️|man climbing|climber|0|🧗🏻‍♂️,🧗🏼‍♂️,🧗🏽‍♂️,🧗🏾‍♂️,🧗🏿‍♂️
🧗‍♀️|woman climbing|climber|0|🧗🏻‍♀️,🧗🏼‍♀️,🧗🏽‍♀️,🧗🏾‍♀️,🧗🏿‍♀️
🤺|person fencing|fencer,fencing,sword|0|
🏇|horse racing|horse,jockey,racehorse,racing|0|🏇🏻,🏇🏼,🏇🏽,🏇🏾,🏇🏿
⛷️|skier|ski,snow|0|
🏂️|snowboarder|ski,snow,snowboard|0|🏂🏻,🏂🏼,🏂🏽,🏂🏾,🏂🏿
🏌️|person golfing|ball,golf|0|🏌🏻,🏌🏼,🏌🏽,🏌🏾,🏌🏿
🏌️‍♂️|man golfing|golf,man|0|🏌🏻‍♂️,🏌🏼‍♂️,🏌🏽‍♂️,🏌🏾‍♂️,🏌🏿‍♂️
🏌️‍♀️|woman golfing|golf,woman|0|🏌🏻‍♀️,🏌🏼‍♀️,🏌🏽‍♀️,🏌🏾‍♀️,🏌🏿‍♀️
🏄️|person surfing|surfing|0|🏄🏻,🏄🏼,🏄🏽,🏄🏾,🏄🏿
🏄‍♂️|man surfing|man,surfing|0|🏄🏻‍♂️,🏄🏼‍♂️,🏄🏽‍♂️,🏄🏾‍♂️,🏄🏿‍♂️
🏄‍♀️|woman surfing|surfing,woman|0|🏄🏻‍♀️,🏄🏼‍♀️,🏄🏽‍♀️,🏄🏾‍♀️,🏄🏿‍♀️
🚣|person rowing boat|boat,rowboat|0|🚣🏻,🚣🏼,🚣🏽,🚣🏾,🚣🏿
🚣‍♂️|man rowing boat|boat,man,rowboat|0|🚣🏻‍♂️,🚣🏼‍♂️,🚣🏽‍♂️,🚣🏾‍♂️,🚣🏿‍♂️
🚣‍♀️|woman rowing boat|boat,rowboat,woman|0|🚣🏻‍♀️,🚣🏼‍♀️,🚣🏽‍♀️,🚣🏾‍♀️,🚣🏿‍♀️
🏊️|person swimming|swim|0|🏊🏻,🏊🏼,🏊🏽,🏊🏾,🏊🏿
🏊‍♂️|man swimming|man,swim|0|🏊🏻‍♂️,🏊🏼‍♂️,🏊🏽‍♂️,🏊🏾‍♂️,🏊🏿‍♂️
🏊‍♀️|woman swimming|swim,woman|0|🏊🏻‍♀️,🏊🏼‍♀️,🏊🏽‍♀️,🏊🏾‍♀️,🏊🏿‍♀️
⛹️|person bouncing ball|ball|0|⛹🏻,⛹🏼,⛹🏽,⛹🏾,⛹🏿
⛹️‍♂️|man bouncing ball|ball,man|0|⛹🏻‍♂️,⛹🏼‍♂️,⛹🏽‍♂️,⛹🏾‍♂️,⛹🏿‍♂️
⛹️‍♀️|woman bouncing ball|ball,woman|0|⛹🏻‍♀️,⛹🏼‍♀️,⛹🏽‍♀️,⛹🏾‍♀️,⛹🏿‍♀️
🏋️|person lifting weights|lifter,weight|0|🏋🏻,🏋🏼,🏋🏽,🏋🏾,🏋🏿
🏋️‍♂️|man lifting weights|man,weight lifter|0|🏋🏻‍♂️,🏋🏼‍♂️,🏋🏽‍♂️,🏋🏾‍♂️,🏋🏿‍♂️
🏋️‍♀️|woman lifting weights|weight lifter,woman|0|🏋🏻‍♀️,🏋🏼‍♀️,🏋🏽‍♀️,🏋🏾‍♀️,🏋🏿‍♀️
🚴|person biking|bicycle,biking,cyclist|0|🚴🏻,🚴🏼,🚴🏽,🚴🏾,🚴🏿
🚴‍♂️|man biking|bicycle,biking,cyclist,man|0|🚴🏻‍♂️,🚴🏼‍♂️,🚴🏽‍♂️,🚴🏾‍♂️,🚴🏿‍♂️
🚴‍♀️|woman biking|bicycle,biking,cyclist,woman|0|🚴🏻‍♀️,🚴🏼‍♀️,🚴🏽‍♀️,🚴🏾‍♀️,🚴🏿‍♀️
🚵|person mountain biking|bicycle,bicyclist,bike,cyclist,mountain|0|🚵🏻,🚵🏼,🚵🏽,🚵🏾,🚵🏿
🚵‍♂️|man mountain biking|bicycle,bike,cyclist,man,mountain|0|🚵🏻‍♂️,🚵🏼‍♂️,🚵🏽‍♂️,🚵🏾‍♂️,🚵🏿‍♂️
🚵‍♀️|woman mountain biking|bicycle,bike,biking,cyclist,mountain,woman|0|🚵🏻‍♀️,🚵🏼‍♀️,🚵🏽‍♀️,🚵🏾‍♀️,🚵🏿‍♀️
🤸|person cartwheeling|cartwheel,gymnastics|0|🤸🏻,🤸🏼,🤸🏽,🤸🏾,🤸🏿
🤸‍♂️|man cartwheeling|cartwheel,gymnastics,man|0|🤸🏻‍♂️,🤸🏼‍♂️,🤸🏽‍♂️,🤸🏾‍♂️,🤸🏿‍♂️
🤸‍♀️|woman cartwheeling|cartwheel,gymnastics,woman|0|🤸🏻‍♀️,🤸🏼‍♀️,🤸🏽‍♀️,🤸🏾‍♀️,🤸🏿‍♀️
🤼|people wrestling|wrestle,wrestler|0|
🤼‍♂️|men wrestling|men,wrestle|0|
🤼‍♀️|women wrestling|women,wrestle|0|
🤽|person playing water polo|polo,water|0|🤽🏻,🤽🏼,🤽🏽,🤽🏾,🤽🏿
🤽‍♂️|man playing water polo|man,water polo|0|🤽🏻‍♂️,🤽🏼‍♂️,🤽🏽‍♂️,🤽🏾‍♂️,🤽🏿‍♂️
🤽‍♀️|woman playing water polo|water polo,woman|0|🤽🏻‍♀️,🤽🏼‍♀️,🤽🏽‍♀️,🤽🏾‍♀️,🤽🏿‍♀️
🤾|person playing handball|ball,handball|0|🤾🏻,🤾🏼,🤾🏽,🤾🏾,🤾🏿
🤾‍♂️|man playing handball|handball,man|0|🤾🏻‍♂️,🤾🏼‍♂️,🤾🏽‍♂️,🤾🏾‍♂️,🤾🏿‍♂️
🤾‍♀️|woman playing handball|handball,woman|0|🤾🏻‍♀️,🤾🏼‍♀️,🤾🏽‍♀️,🤾🏾‍♀️,🤾🏿‍♀️
🤹|person juggling|balance,juggle,multitask,skill|0|🤹🏻,🤹🏼,🤹🏽,🤹🏾,🤹🏿
🤹‍♂️|man juggling|juggling,man,multitask|0|🤹🏻‍♂️,🤹🏼‍♂️,🤹🏽‍♂️,🤹🏾‍♂️,🤹🏿‍♂️
🤹‍♀️|woman juggling|juggling,multitask,woman|0|🤹🏻‍♀️,🤹🏼‍♀️,🤹🏽‍♀️,🤹🏾‍♀️,🤹🏿‍♀️
🧘|person in lotus position|meditation,yoga|0|🧘🏻,🧘🏼,🧘🏽,🧘🏾,🧘🏿
🧘‍♂️|man in lotus position|meditation,yoga|0|🧘🏻‍♂️,🧘🏼‍♂️,🧘🏽‍♂️,🧘🏾‍♂️,🧘🏿‍♂️
🧘‍♀️|woman in lotus position|meditation,yoga|0|🧘🏻‍♀️,🧘🏼‍♀️,🧘🏽‍♀️,🧘🏾‍♀️,🧘🏿‍♀️
🛀|person taking bath|bath,bathtub|0|🛀🏻,🛀🏼,🛀🏽,🛀🏾,🛀🏿
🛌|person in bed|good night,hotel,sleep|0|🛌🏻,🛌🏼,🛌🏽,🛌🏾,🛌🏿
🧑‍🤝‍🧑|people holding hands|couple,hand,hold,holding hands,person|0|🧑🏻‍🤝‍🧑🏻,🧑🏻‍🤝‍🧑🏼,🧑🏻‍🤝‍🧑🏽,🧑🏻‍🤝‍🧑🏾,🧑🏻‍🤝‍🧑🏿,🧑🏼‍🤝‍🧑🏻,🧑🏼‍🤝‍🧑🏼,🧑🏼‍🤝‍🧑🏽,🧑🏼‍🤝‍🧑🏾,🧑🏼‍🤝‍🧑🏿,🧑🏽‍🤝‍🧑🏻,🧑🏽‍🤝‍🧑🏼,🧑🏽‍🤝‍🧑🏽,🧑🏽‍🤝‍🧑🏾,🧑🏽‍🤝‍🧑🏿,🧑🏾‍🤝‍🧑🏻,🧑🏾‍🤝‍🧑🏼,🧑🏾‍🤝‍🧑🏽,🧑🏾‍🤝‍🧑🏾,🧑🏾‍🤝‍🧑🏿,🧑🏿‍🤝‍🧑🏻,🧑🏿‍🤝‍🧑🏼,🧑🏿‍🤝‍🧑🏽,🧑🏿‍🤝‍🧑🏾,🧑🏿‍🤝‍🧑🏿
👭|women holding hands|couple,hand,holding hands,women|0|👭🏻,👭🏼,👭🏽,👭🏾,👭🏿,👩🏻‍🤝‍👩🏼,👩🏻‍🤝‍👩🏽,👩🏻‍🤝‍👩🏾,👩🏻‍🤝‍👩🏿,👩🏼‍🤝‍👩🏻,👩🏼‍🤝‍👩🏽,👩🏼‍🤝‍👩🏾,👩🏼‍🤝‍👩🏿,👩🏽‍🤝‍👩🏻,👩🏽‍🤝‍👩🏼,👩🏽‍🤝‍👩🏾,👩🏽‍🤝‍👩🏿,👩🏾‍🤝‍👩🏻,👩🏾‍🤝‍👩🏼,👩🏾‍🤝‍👩🏽,👩🏾‍🤝‍👩🏿,👩🏿‍🤝‍👩🏻,👩🏿‍🤝‍👩🏼,👩🏿‍🤝‍👩🏽,👩🏿‍🤝‍👩🏾
👫|woman and man holding hands|couple,hand,hold,holding hands,man,woman|0|👫🏻,👫🏼,👫🏽,👫🏾,👫🏿,👩🏻‍🤝‍👨🏼,👩🏻‍🤝‍👨🏽,👩🏻‍🤝‍👨🏾,👩🏻‍🤝‍👨🏿,👩🏼‍🤝‍👨🏻,👩🏼‍🤝‍👨🏽,👩🏼‍🤝‍👨🏾,👩🏼‍🤝‍👨🏿,👩🏽‍🤝‍👨🏻,👩🏽‍🤝‍👨🏼,👩🏽‍🤝‍👨🏾,👩🏽‍🤝‍👨🏿,👩🏾‍🤝‍👨🏻,👩🏾‍🤝‍👨🏼,👩🏾‍🤝‍👨🏽,👩🏾‍🤝‍👨🏿,👩🏿‍🤝‍👨🏻,👩🏿‍🤝‍👨🏼,👩🏿‍🤝‍👨🏽,👩🏿‍🤝‍👨🏾
👬|men holding hands|couple,gemini,holding hands,man,men,twins|0|👬🏻,👬🏼,👬🏽,👬🏾,👬🏿,👨🏻‍🤝‍👨🏼,👨🏻‍🤝‍👨🏽,👨🏻‍🤝‍👨🏾,👨🏻‍🤝‍👨🏿,👨🏼‍🤝‍👨🏻,👨🏼‍🤝‍👨🏽,👨🏼‍🤝‍👨🏾,👨🏼‍🤝‍👨🏿,👨🏽‍🤝‍👨🏻,👨🏽‍🤝‍👨🏼,👨🏽‍🤝‍👨🏾,👨🏽‍🤝‍👨🏿,👨🏾‍🤝‍👨🏻,👨🏾‍🤝‍👨🏼,👨🏾‍🤝‍👨🏽,👨🏾‍🤝‍👨🏿,👨🏿‍🤝‍👨🏻,👨🏿‍🤝‍👨🏼,👨🏿‍🤝‍👨🏽,👨🏿‍🤝‍👨🏾
💏|kiss|couple|0|💏🏻,💏🏼,💏🏽,💏🏾,💏🏿,🧑🏻‍❤️‍💋‍🧑🏼,🧑🏻‍❤️‍💋‍🧑🏽,🧑🏻‍❤️‍💋‍🧑🏾,🧑🏻‍❤️‍💋‍🧑🏿,🧑🏼‍❤️‍💋‍🧑🏻,🧑🏼‍❤️‍💋‍🧑🏽,🧑🏼‍❤️‍💋‍🧑🏾,🧑🏼‍❤️‍💋‍🧑🏿,🧑🏽‍❤️‍💋‍🧑🏻,🧑🏽‍❤️‍💋‍🧑🏼,🧑🏽‍❤️‍💋‍🧑🏾,🧑🏽‍❤️‍💋‍🧑🏿,🧑🏾‍❤️‍💋‍🧑🏻,🧑🏾‍❤️‍💋‍🧑🏼,🧑🏾‍❤️‍💋‍🧑🏽,🧑🏾‍❤️‍💋‍🧑🏿,🧑🏿‍❤️‍💋‍🧑🏻,🧑🏿‍❤️‍💋‍🧑🏼,🧑🏿‍❤️‍💋‍🧑🏽,🧑🏿‍❤️‍💋‍🧑🏾
👩‍❤️‍💋‍👨|kiss: woman, man|couple,kiss,man,woman|0|👩🏻‍❤️‍💋‍👨🏻,👩🏻‍❤️‍💋‍👨🏼,👩🏻‍❤️‍💋‍👨🏽,👩🏻‍❤️‍💋‍👨🏾,👩🏻‍❤️‍💋‍👨🏿,👩🏼‍❤️‍💋‍👨🏻,👩🏼‍❤️‍💋‍👨🏼,👩🏼‍❤️‍💋‍👨🏽,👩🏼‍❤️‍💋‍👨🏾,👩🏼‍❤️‍💋‍👨🏿,👩🏽‍❤️‍💋‍👨🏻,👩🏽‍❤️‍💋‍👨🏼,👩🏽‍❤️‍💋‍👨🏽,👩🏽‍❤️‍💋‍👨🏾,👩🏽‍❤️‍💋‍👨🏿,👩🏾‍❤️‍💋‍👨🏻,👩🏾‍❤️‍💋‍👨🏼,👩🏾‍❤️‍💋‍👨🏽,👩🏾‍❤️‍💋‍👨🏾,👩🏾‍❤️‍💋‍👨🏿,👩🏿‍❤️‍💋‍👨🏻,👩🏿‍❤️‍💋‍👨🏼,👩🏿‍❤️‍💋‍👨🏽,👩🏿‍❤️‍💋‍👨🏾,👩🏿‍❤️‍💋‍👨🏿
👨‍❤️‍💋‍👨|kiss: man, man|couple,kiss,man|0|👨🏻‍❤️‍💋‍👨🏻,👨🏻‍❤️‍💋‍👨🏼,👨🏻‍❤️‍💋‍👨🏽,👨🏻‍❤️‍💋‍👨🏾,👨🏻‍❤️‍💋‍👨🏿,👨🏼‍❤️‍💋‍👨🏻,👨🏼‍❤️‍💋‍👨🏼,👨🏼‍❤️‍💋‍👨🏽,👨🏼‍❤️‍💋‍👨🏾,👨🏼‍❤️‍💋‍👨🏿,👨🏽‍❤️‍💋‍👨🏻,👨🏽‍❤️‍💋‍👨🏼,👨🏽‍❤️‍💋‍👨🏽,👨🏽‍❤️‍💋‍👨🏾,👨🏽‍❤️‍💋‍👨🏿,👨🏾‍❤️‍💋‍👨🏻,👨🏾‍❤️‍💋‍👨🏼,👨🏾‍❤️‍💋‍👨🏽,👨🏾‍❤️‍💋‍👨🏾,👨🏾‍❤️‍💋‍👨🏿,👨🏿‍❤️‍💋‍👨🏻,👨🏿‍❤️‍💋‍👨🏼,👨🏿‍❤️‍💋‍👨🏽,👨🏿‍❤️‍💋‍👨🏾,👨🏿‍❤️‍💋‍👨🏿
👩‍❤️‍💋‍👩|kiss: woman, woman|couple,kiss,woman|0|👩🏻‍❤️‍💋‍👩🏻,👩🏻‍❤️‍💋‍👩🏼,👩🏻‍❤️‍💋‍👩🏽,👩🏻‍❤️‍💋‍👩🏾,👩🏻‍❤️‍💋‍👩🏿,👩🏼‍❤️‍💋‍👩🏻,👩🏼‍❤️‍💋‍👩🏼,👩🏼‍❤️‍💋‍👩🏽,👩🏼‍❤️‍💋‍👩🏾,👩🏼‍❤️‍💋‍👩🏿,👩🏽‍❤️‍💋‍👩🏻,👩🏽‍❤️‍💋‍👩🏼,👩🏽‍❤️‍💋‍👩🏽,👩🏽‍❤️‍💋‍👩🏾,👩🏽‍❤️‍💋‍👩🏿,👩🏾‍❤️‍💋‍👩🏻,👩🏾‍❤️‍💋‍👩🏼,👩🏾‍❤️‍💋‍👩🏽,👩🏾‍❤️‍💋‍👩🏾,👩🏾‍❤️‍💋‍👩🏿,👩🏿‍❤️‍💋‍👩🏻,👩🏿‍❤️‍💋‍👩🏼,👩🏿‍❤️‍💋‍👩🏽,👩🏿‍❤️‍💋‍👩🏾,👩🏿‍❤️‍💋‍👩🏿
💑|couple with heart|couple,love|0|💑🏻,💑🏼,💑🏽,💑🏾,💑🏿,🧑🏻‍❤️‍🧑🏼,🧑🏻‍❤️‍🧑🏽,🧑🏻‍❤️‍🧑🏾,🧑🏻‍❤️‍🧑🏿,🧑🏼‍❤️‍🧑🏻,🧑🏼‍❤️‍🧑🏽,🧑🏼‍❤️‍🧑🏾,🧑🏼‍❤️‍🧑🏿,🧑🏽‍❤️‍🧑🏻,🧑🏽‍❤️‍🧑🏼,🧑🏽‍❤️‍🧑🏾,🧑🏽‍❤️‍🧑🏿,🧑🏾‍❤️‍🧑🏻,🧑🏾‍❤️‍🧑🏼,🧑🏾‍❤️‍🧑🏽,🧑🏾‍❤️‍🧑🏿,🧑🏿‍❤️‍🧑🏻,🧑🏿‍❤️‍🧑🏼,🧑🏿‍❤️‍🧑🏽,🧑🏿‍❤️‍🧑🏾
👩‍❤️‍👨|couple with heart: woman, man|couple,couple with heart,love,man,woman|0|👩🏻‍❤️‍👨🏻,👩🏻‍❤️‍👨🏼,👩🏻‍❤️‍👨🏽,👩🏻‍❤️‍👨🏾,👩🏻‍❤️‍👨🏿,👩🏼‍❤️‍👨🏻,👩🏼‍❤️‍👨🏼,👩🏼‍❤️‍👨🏽,👩🏼‍❤️‍👨🏾,👩🏼‍❤️‍👨🏿,👩🏽‍❤️‍👨🏻,👩🏽‍❤️‍👨🏼,👩🏽‍❤️‍👨🏽,👩🏽‍❤️‍👨🏾,👩🏽‍❤️‍👨🏿,👩🏾‍❤️‍👨🏻,👩🏾‍❤️‍👨🏼,👩🏾‍❤️‍👨🏽,👩🏾‍❤️‍👨🏾,👩🏾‍❤️‍👨🏿,👩🏿‍❤️‍👨🏻,👩🏿‍❤️‍👨🏼,👩🏿‍❤️‍👨🏽,👩🏿‍❤️‍👨🏾,👩🏿‍❤️‍👨🏿
👨‍❤️‍👨|couple with heart: man, man|couple,couple with heart,love,man|0|👨🏻‍❤️‍👨🏻,👨🏻‍❤️‍👨🏼,👨🏻‍❤️‍👨🏽,👨🏻‍❤️‍👨🏾,👨🏻‍❤️‍👨🏿,👨🏼‍❤️‍👨🏻,👨🏼‍❤️‍👨🏼,👨🏼‍❤️‍👨🏽,👨🏼‍❤️‍👨🏾,👨🏼‍❤️‍👨🏿,👨🏽‍❤️‍👨🏻,👨🏽‍❤️‍👨🏼,👨🏽‍❤️‍👨🏽,👨🏽‍❤️‍👨🏾,👨🏽‍❤️‍👨🏿,👨🏾‍❤️‍👨🏻,👨🏾‍❤️‍👨🏼,👨🏾‍❤️‍👨🏽,👨🏾‍❤️‍👨🏾,👨🏾‍❤️‍👨🏿,👨🏿‍❤️‍👨🏻,👨🏿‍❤️‍👨🏼,👨🏿‍❤️‍👨🏽,👨🏿‍❤️‍👨🏾,👨🏿‍❤️‍👨🏿
👩‍❤️‍👩|couple with heart: woman, woman|couple,couple with heart,love,woman|0|👩🏻‍❤️‍👩🏻,👩🏻‍❤️‍👩🏼,👩🏻‍❤️‍👩🏽,👩🏻‍❤️‍👩🏾,👩🏻‍❤️‍👩🏿,👩🏼‍❤️‍👩🏻,👩🏼‍❤️‍👩🏼,👩🏼‍❤️‍👩🏽,👩🏼‍❤️‍👩🏾,👩🏼‍❤️‍👩🏿,👩🏽‍❤️‍👩🏻,👩🏽‍❤️‍👩🏼,👩🏽‍❤️‍👩🏽,👩🏽‍❤️‍👩🏾,👩🏽‍❤️‍👩🏿,👩🏾‍❤️‍👩🏻,👩🏾‍❤️‍👩🏼,👩🏾‍❤️‍👩🏽,👩🏾‍❤️‍👩🏾,👩🏾‍❤️‍👩🏿,👩🏿‍❤️‍👩🏻,👩🏿‍❤️‍👩🏼,👩🏿‍❤️‍👩🏽,👩🏿‍❤️‍👩🏾,👩🏿‍❤️‍👩🏿
👪️|family|family|0|
👨‍👩‍👦|family: man, woman, boy|boy,family,man,woman|0|
👨‍👩‍👧|family: man, woman, girl|family,girl,man,woman|0|
👨‍👩‍👧‍👦|family: man, woman, girl, boy|boy,family,girl,man,woman|0|
👨‍👩‍👦‍👦|family: man, woman, boy, boy|boy,family,man,woman|0|
👨‍👩‍👧‍👧|family: man, woman, girl, girl|family,girl,man,woman|0|
👨‍👨‍👦|family: man, man, boy|boy,family,man|0|
👨‍👨‍👧|family: man, man, girl|family,girl,man|0|
👨‍👨‍👧‍👦|family: man, man, girl, boy|boy,family,girl,man|0|
👨‍👨‍👦‍👦|family: man, man, boy, boy|boy,family,man|0|
👨‍👨‍👧‍👧|family: man, man, girl, girl|family,girl,man|0|
👩‍👩‍👦|family: woman, woman, boy|boy,family,woman|0|
👩‍👩‍👧|family: woman, woman, girl|family,girl,woman|0|
👩‍👩‍👧‍👦|family: woman, woman, girl, boy|boy,family,girl,woman|0|
👩‍👩‍👦‍👦|family: woman, woman, boy, boy|boy,family,woman|0|
👩‍👩‍👧‍👧|family: woman, woman, girl, girl|family,girl,woman|0|
👨‍👦|family: man, boy|boy,family,man|0|
👨‍👦‍👦|family: man, boy, boy|boy,family,man|0|
👨‍👧|family: man, girl|family,girl,man|0|
👨‍👧‍👦|family: man, girl, boy|boy,family,girl,man|0|
👨‍👧‍👧|family: man, girl, girl|family,girl,man|0|
👩‍👦|family: woman, boy|boy,family,woman|0|
👩‍👦‍👦|family: woman, boy, boy|boy,family,woman|0|
👩‍👧|family: woman, girl|family,girl,woman|0|
👩‍👧‍👦|family: woman, girl, boy|boy,family,girl,woman|0|
👩‍👧‍👧|family: woman, girl, girl|family,girl,woman|0|
🗣️|speaking head|face,head,silhouette,speak,speaking|0|
👤|bust in silhouette|bust,silhouette|0|
👥|busts in silhouette|bust,silhouette|0|
🫂|people hugging|goodbye,hello,hug,thanks|0|
👣|footprints|clothing,footprint,print|0|
🐵|monkey face|face,monkey|1|
🐒|monkey|monkey|1|
🦍|gorilla|gorilla|1|
🦧|orangutan|ape|1|
🐶|dog face|dog,face,pet|1|
🐕️|dog|pet|1|
🦮|guide dog|accessibility,blind,guide|1|
🐕‍🦺|service dog|accessibility,assistance,dog,service|1|
🐩|poodle|dog|1|
🐺|wolf|face|1|
🦊|fox|face|1|
🦝|raccoon|curious,sly|1|
🐱|cat face|cat,face,pet|1|
🐈️|cat|pet|1|
🐈‍⬛|black cat|black,cat,unlucky|1|
🦁|lion|face,leo,zodiac|1|
🐯|tiger face|face,tiger|1|
🐅|tiger|tiger|1|
🐆|leopard|leopard|1|
🐴|horse face|face,horse|1|
🫎|moose|animal,antlers,elk,mammal|1|
🫏|donkey|animal,ass,burro,mammal,mule,stubborn|1|
🐎|horse|equestrian,racehorse,racing|1|
🦄|unicorn|face|1|
🦓|zebra|stripe|1|
🦌|deer|deer|1|
🦬|bison|buffalo,herd,wisent|1|
🐮|cow face|cow,face|1|
🐂|ox|bull,taurus,zodiac|1|
🐃|water buffalo|buffalo,water|1|
🐄|cow|cow|1|
🐷|pig face|face,pig|1|
🐖|pig|sow|1|
🐗|boar|pig|1|
🐽|pig nose|face,nose,pig|1|
🐏|ram|aries,male,sheep,zodiac|1|
🐑|ewe|female,sheep|1|
🐐|goat|capricorn,zodiac|1|
🐪|camel|dromedary,hump|1|
🐫|two-hump camel|bactrian,camel,hump|1|
🦙|llama|alpaca,guanaco,vicuña,wool|1|
🦒|giraffe|spots|1|
🐘|elephant|elephant|1|
🦣|mammoth|extinction,large,tusk,woolly|1|
🦏|rhinoceros|rhinoceros|1|
🦛|hippopotamus|hippo|1|
🐭|mouse face|face,mouse|1|
🐁|mouse|mouse|1|
🐀|rat|rat|1|
🐹|hamster|face,pet|1|
🐰|rabbit face|bunny,face,pet,rabbit|1|
🐇|rabbit|bunny,pet|1|
🐿️|chipmunk|squirrel|1|
🦫|beaver|dam|1|
🦔|hedgehog|spiny|1|
🦇|bat|vampire|1|
🐻|bear|face|1|
🐻‍❄️|polar bear|arctic,bear,white|1|
🐨|koala|face,marsupial|1|
🐼|panda|face|1|
🦥|sloth|lazy,slow|1|
🦦|otter|fishing,playful|1|
🦨|skunk|stink|1|
🦘|kangaroo|joey,jump,marsupial|1|
🦡|badger|honey badger,pester|1|
🐾|paw prints|feet,paw,print|1|
🦃|turkey|bird|1|
🐔|chicken|bird|1|
🐓|rooster|bird|1|
🐣|hatching chick|baby,bird,chick,hatching|1|
🐤|baby chick|baby,bird,chick|1|
🐥|front-facing baby chick|baby,bird,chick|1|
🐦️|bird|bird|1|
🐧|penguin|bird|1|
🕊️|dove|bird,fly,peace|1|
🦅|eagle|bird|1|
🦆|duck|bird|1|
🦢|swan|bird,cygnet,ugly duckling|1|
🦉|owl|bird,wise|1|
🦤|dodo|extinction,large,mauritius|1|
🪶|feather|bird,flight,light,plumage|1|
🦩|flamingo|flamboyant,tropical|1|
🦚|peacock|bird,ostentatious,peahen,proud|1|
🦜|parrot|bird,pirate,talk|1|
🪽|wing|angelic,aviation,bird,flying,mythology|1|
🐦‍⬛|black bird|bird,black,crow,raven,rook|1|
🪿|goose|bird,fowl,honk,silly|1|
🐸|frog|face|1|
🐊|crocodile|crocodile|1|
🐢|turtle|terrapin,tortoise|1|
🦎|lizard|reptile|1|
🐍|snake|bearer,ophiuchus,serpent,zodiac|1|
🐲|dragon face|dragon,face,fairy tale|1|
🐉|dragon|fairy tale|1|
🦕|sauropod|brachiosaurus,brontosaurus,diplodocus|1|
🦖|T-Rex|t-rex,tyrannosaurus rex|1|
🐳|spouting whale|face,spouting,whale|1|
🐋|whale|whale|1|
🐬|dolphin|flipper|1|
🦭|seal|sea lion|1|
🐟️|fish|pisces,zodiac|1|
🐠|tropical fish|fish,tropical|1|
🐡|blowfish|fish|1|
🦈|shark|fish|1|
🐙|octopus|octopus|1|
🐚|spiral shell|shell,spiral|1|
🪸|coral|ocean,reef|1|
🪼|jellyfish|burn,invertebrate,jelly,marine,ouch,stinger|1|
🐌|snail|snail|1|
🦋|butterfly|insect,pretty|1|
🐛|bug|insect|1|
🐜|ant|insect|1|
🐝|honeybee|bee,insect|1|
🪲|beetle|bug,insect|1|
🐞|lady beetle|beetle,insect,ladybird,ladybug|1|
🦗|cricket|grasshopper|1|
🪳|cockroach|insect,pest,roach|1|
🕷️|spider|insect|1|
🕸️|spider web|spider,web|1|
🦂|scorpion|scorpio,zodiac|1|
🦟|mosquito|disease,fever,malaria,pest,virus|1|
🪰|fly|disease,maggot,pest,rotting|1|
🪱|worm|annelid,earthworm,parasite|1|
🦠|microbe|amoeba,bacteria,virus|1|
💐|bouquet|flower|1|
🌸|cherry blossom|blossom,cherry,flower|1|
💮|white flower|flower|1|
🪷|lotus|buddhism,flower,hinduism,purity|1|
🏵️|rosette|plant|1|
🌹|rose|flower|1|
🥀|wilted flower|flower,wilted|1|
🌺|hibiscus|flower|1|
🌻|sunflower|flower,sun|1|
🌼|blossom|flower|1|
🌷|tulip|flower|1|
🪻|hyacinth|bluebonnet,flower,lavender,lupine,snapdragon|1|
🌱|seedling|young|1|
🪴|potted plant|boring,grow,house,nurturing,plant,useless|1|
🌲|evergreen tree|tree|1|
🌳|deciduous tree|deciduous,shedding,tree|1|
🌴|palm tree|palm,tree|1|
🌵|cactus|plant|1|
🌾|sheaf of rice|ear,grain,rice|1|
🌿|herb|leaf|1|
☘️|shamrock|plant|1|
🍀|four leaf clover|4,clover,four,four-leaf clover,leaf|1|
🍁|maple leaf|falling,leaf,maple|1|
🍂|fallen leaf|falling,leaf|1|
🍃|leaf fluttering in wind|blow,flutter,leaf,wind|1|
🪹|empty nest|nesting|1|
🪺|nest with eggs|nesting|1|
🍄|mushroom|toadstool|1|
🍇|grapes|fruit,grape|2|
🍈|melon|fruit|2|
🍉|watermelon|fruit|2|
🍊|tangerine|fruit,orange|2|
🍋|lemon|citrus,fruit|2|
🍌|banana|fruit|2|
🍍|pineapple|fruit|2|
🥭|mango|fruit,tropical|2|
🍎|red apple|apple,fruit,red|2|
🍏|green apple|apple,fruit,green|2|
🍐|pear|fruit|2|
🍑|peach|fruit|2|
🍒|cherries|berries,cherry,fruit,red|2|
🍓|strawberry|berry,fruit|2|
🫐|blueberries|berry,bilberry,blue,blueberry|2|
🥝|kiwi fruit|food,fruit,kiwi|2|
🍅|tomato|fruit,vegetable|2|
🫒|olive|food|2|
🥥|coconut|palm,piña colada|2|
🥑|avocado|food,fruit|2|
🍆|eggplant|aubergine,vegetable|2|
🥔|potato|food,vegetable|2|
🥕|carrot|food,vegetable|2|
🌽|ear of corn|corn,ear,maize,maze|2|
🌶️|hot pepper|hot,pepper|2|
🫑|bell pepper|capsicum,pepper,vegetable|2|
🥒|cucumber|food,pickle,vegetable|2|
🥬|leafy green|bok choy,cabbage,kale,lettuce|2|
🥦|broccoli|wild cabbage|2|
🧄|garlic|flavoring|2|
🧅|onion|flavoring|2|
🥜|peanuts|food,nut,peanut,vegetable|2|
🫘|beans|food,kidney,legume|2|
🌰|chestnut|plant|2|
🫚|ginger root|beer,root,spice|2|
🫛|pea pod|beans,edamame,legume,pea,pod,vegetable|2|
🍞|bread|loaf|2|
🥐|croissant|bread,breakfast,food,french,roll|2|
🥖|baguette bread|baguette,bread,food,french|2|
🫓|flatbread|arepa,lavash,naan,pita|2|
🥨|pretzel|twisted|2|
🥯|bagel|bakery,breakfast,schmear|2|
🥞|pancakes|breakfast,crêpe,food,hotcake,pancake|2|
🧇|waffle|breakfast,indecisive,iron|2|
🧀|cheese wedge|cheese|2|
🍖|meat on bone|bone,meat|2|
🍗|poultry leg|bone,chicken,drumstick,leg,poultry|2|
🥩|cut of meat|chop,lambchop,porkchop,steak|2|
🥓|bacon|breakfast,food,meat|2|
🍔|hamburger|burger|2|
🍟|french fries|french,fries|2|
🍕|pizza|cheese,slice|2|
🌭|hot dog|frankfurter,hotdog,sausage|2|
🥪|sandwich|bread|2|
🌮|taco|mexican|2|
🌯|burrito|mexican,wrap|2|
🫔|tamale|mexican,wrapped|2|
🥙|stuffed flatbread|falafel,flatbread,food,gyro,kebab,stuffed|2|
🧆|falafel|chickpea,meatball|2|
🥚|egg|breakfast,food|2|
🍳|cooking|breakfast,egg,frying,pan|2|
🥘|shallow pan of food|casserole,food,paella,pan,shallow|2|
🍲|pot of food|pot,stew|2|
🫕|fondue|cheese,chocolate,melted,pot,swiss|2|
🥣|bowl with spoon|breakfast,cereal,congee|2|
🥗|green salad|food,green,salad|2|
🍿|popcorn|popcorn|2|
🧈|butter|dairy|2|
🧂|salt|condiment,shaker|2|
🥫|canned food|can|2|
🍱|bento box|bento,box|2|
🍘|rice cracker|cracker,rice|2|
🍙|rice ball|ball,japanese,rice|2|
🍚|cooked rice|cooked,rice|2|
🍛|curry rice|curry,rice|2|
🍜|steaming bowl|bowl,noodle,ramen,steaming|2|
🍝|spaghetti|pasta|2|
🍠|roasted sweet potato|potato,roasted,sweet|2|
🍢|oden|kebab,seafood,skewer,stick|2|
🍣|sushi|sushi|2|
🍤|fried shrimp|fried,prawn,shrimp,tempura|2|
🍥|fish cake with swirl|cake,fish,pastry,swirl|2|
🥮|moon cake|autumn,festival,yuèbǐng|2|
🍡|dango|dessert,japanese,skewer,stick,sweet|2|
🥟|dumpling|empanada,gyōza,jiaozi,pierogi,potsticker|2|
🥠|fortune cookie|prophecy|2|
🥡|takeout box|oyster pail|2|
🦀|crab|cancer,zodiac|2|
🦞|lobster|bisque,claws,seafood|2|
🦐|shrimp|food,shellfish,small|2|
🦑|squid|food,molusc|2|
🦪|oyster|diving,pearl|2|
🍦|soft ice cream|cream,dessert,ice,icecream,soft,sweet|2|
🍧|shaved ice|dessert,ice,shaved,sweet|2|
🍨|ice cream|cream,dessert,ice,sweet|2|
🍩|doughnut|breakfast,dessert,donut,sweet|2|
🍪|cookie|dessert,sweet|2|
🎂|birthday cake|birthday,cake,celebration,dessert,pastry,sweet|2|
🍰|shortcake|cake,dessert,pastry,slice,sweet|2|
🧁|cupcake|bakery,sweet|2|
🥧|pie|filling,pastry|2|
🍫|chocolate bar|bar,chocolate,dessert,sweet|2|
🍬|candy|dessert,sweet|2|
🍭|lollipop|candy,dessert,sweet|2|
🍮|custard|dessert,pudding,sweet|2|
🍯|honey pot|honey,honeypot,pot,sweet|2|
🍼|baby bottle|baby,bottle,drink,milk|2|
🥛|glass of milk|drink,glass,milk|2|
☕️|hot beverage|beverage,coffee,drink,hot,steaming,tea|2|
🫖|teapot|drink,pot,tea|2|
🍵|teacup without handle|beverage,cup,drink,tea,teacup|2|
🍶|sake|bar,beverage,bottle,cup,drink|2|
🍾|bottle with popping cork|bar,bottle,cork,drink,popping|2|
🍷|wine glass|bar,beverage,drink,glass,wine|2|
🍸️|cocktail glass|bar,cocktail,drink,glass|2|
🍹|tropical drink|bar,drink,tropical|2|
🍺|beer mug|bar,beer,drink,mug|2|
🍻|clinking beer mugs|bar,beer,clink,drink,mug|2|
🥂|clinking glasses|celebrate,clink,drink,glass|2|
🥃|tumbler glass|glass,liquor,shot,tumbler,whisky|2|
🫗|pouring liquid|drink,empty,glass,spill|2|
🥤|cup with straw|juice,soda|2|
🧋|bubble tea|bubble,milk,pearl,tea|2|
🧃|beverage box|beverage,box,juice,straw,sweet|2|
🧉|mate|drink|2|
🧊|ice|cold,ice cube,iceberg|2|
🥢|chopsticks|hashi|2|
🍽️|fork and knife with plate|cooking,fork,knife,plate|2|
🍴|fork and knife|cooking,cutlery,fork,knife|2|
🥄|spoon|tableware|2|
🔪|kitchen knife|cooking,hocho,knife,tool,weapon|2|
🫙|jar|condiment,container,empty,sauce,store|2|
🏺|amphora|aquarius,cooking,drink,jug,zodiac|2|
🌍️|globe showing Europe-Africa|africa,earth,europe,globe,globe showing europe-africa,world|3|
🌎️|globe showing Americas|americas,earth,globe,globe showing americas,world|3|
🌏️|globe showing Asia-Australia|asia,australia,earth,globe,globe showing asia-australia,world|3|
🌐|globe with meridians|earth,globe,meridians,world|3|
🗺️|world map|map,world|3|
🗾|map of Japan|japan,map,map of japan|3|
🧭|compass|magnetic,navigation,orienteering|3|
🏔️|snow-capped mountain|cold,mountain,snow|3|
⛰️|mountain|mountain|3|
🌋|volcano|eruption,mountain|3|
🗻|mount fuji|fuji,mountain|3|
🏕️|camping|camping|3|
🏖️|beach with umbrella|beach,umbrella|3|
🏜️|desert|desert|3|
🏝️|desert island|desert,island|3|
🏞️|national park|park|3|
🏟️|stadium|stadium|3|
🏛️|classical building|classical|3|
🏗️|building construction|construction|3|
🧱|brick|bricks,clay,mortar,wall|3|
🪨|rock|boulder,heavy,solid,stone|3|
🪵|wood|log,lumber,timber|3|
🛖|hut|house,roundhouse,yurt|3|
🏘️|houses|houses|3|
🏚️|derelict house|derelict,house|3|
🏠️|house|home|3|
🏡|house with garden|garden,home,house|3|
🏢|office building|building|3|
🏣|Japanese post office|japanese,japanese post office,post|3|
🏤|post office|european,post|3|
🏥|hospital|doctor,medicine|3|
🏦|bank|building|3|
🏨|hotel|building|3|
🏩|love hotel|hotel,love|3|
🏪|convenience store|convenience,store|3|
🏫|school|building|3|
🏬|department store|department,store|3|
🏭️|factory|building|3|
🏯|Japanese castle|castle,japanese|3|
🏰|castle|european|3|
💒|wedding|chapel,romance|3|
🗼|Tokyo tower|tokyo,tower|3|
🗽|Statue of Liberty|liberty,statue,statue of liberty|3|
⛪️|church|christian,cross,religion|3|
🕌|mosque|islam,muslim,religion|3|
🛕|hindu temple|hindu,temple|3|
🕍|synagogue|jew,jewish,religion,temple|3|
⛩️|shinto shrine|religion,shinto,shrine|3|
🕋|kaaba|islam,muslim,religion|3|
⛲️|fountain|fountain|3|
⛺️|tent|camping|3|
🌁|foggy|fog|3|
🌃|night with stars|night,star|3|
🏙️|cityscape|city|3|
🌄|sunrise over mountains|morning,mountain,sun,sunrise|3|
🌅|sunrise|morning,sun|3|
🌆|cityscape at dusk|city,dusk,evening,landscape,sunset|3|
🌇|sunset|dusk,sun|3|
🌉|bridge at night|bridge,night|3|
♨️|hot springs|hot,hotsprings,springs,steaming|3|
🎠|carousel horse|carousel,horse|3|
🛝|playground slide|amusement park,play|3|
🎡|ferris wheel|amusement park,ferris,wheel|3|
🎢|roller coaster|amusement park,coaster,roller|3|
💈|barber pole|barber,haircut,pole|3|
🎪|circus tent|circus,tent|3|
🚂|locomotive|engine,railway,steam,train|3|
🚃|railway car|car,electric,railway,train,tram,trolleybus|3|
🚄|high-speed train|railway,shinkansen,speed,train|3|
🚅|bullet train|bullet,railway,shinkansen,speed,train|3|
🚆|train|railway|3|
🚇️|metro|subway|3|
🚈|light rail|railway|3|
🚉|station|railway,train|3|
🚊|tram|trolleybus|3|
🚝|monorail|vehicle|3|
🚞|mountain railway|car,mountain,railway|3|
🚋|tram car|car,tram,trolleybus|3|
🚌|bus|vehicle|3|
🚍️|oncoming bus|bus,oncoming|3|
🚎|trolleybus|bus,tram,trolley|3|
🚐|minibus|bus|3|
🚑️|ambulance|vehicle|3|
🚒|fire engine|engine,fire,truck|3|
🚓|police car|car,patrol,police|3|
🚔️|oncoming police car|car,oncoming,police|3|
🚕|taxi|vehicle|3|
🚖|oncoming taxi|oncoming,taxi|3|
🚗|automobile|car|3|
🚘️|oncoming automobile|automobile,car,oncoming|3|
🚙|sport utility vehicle|recreational,sport utility|3|
🛻|pickup truck|pick-up,pickup,truck|3|
🚚|delivery truck|delivery,truck|3|
🚛|articulated lorry|lorry,semi,truck|3|
🚜|tractor|vehicle|3|
🏎️|racing car|car,racing|3|
🏍️|motorcycle|racing|3|
🛵|motor scooter|motor,scooter|3|
🦽|manual wheelchair|accessibility|3|
🦼|motorized wheelchair|accessibility|3|
🛺|auto rickshaw|tuk tuk|3|
🚲️|bicycle|bike|3|
🛴|kick scooter|kick,scooter|3|
🛹|skateboard|board|3|
🛼|roller skate|roller,skate|3|
🚏|bus stop|bus,stop|3|
🛣️|motorway|highway,road|3|
🛤️|railway track|railway,train|3|
🛢️|oil drum|drum,oil|3|
⛽️|fuel pump|diesel,fuel,fuelpump,gas,pump,station|3|
🛞|wheel|circle,tire,turn|3|
🚨|police car light|beacon,car,light,police,revolving|3|
🚥|horizontal traffic light|light,signal,traffic|3|
🚦|vertical traffic light|light,signal,traffic|3|
🛑|stop sign|octagonal,sign,stop|3|
🚧|construction|barrier|3|
⚓️|anchor|ship,tool|3|
🛟|ring buoy|float,life preserver,life saver,rescue,safety|3|
⛵️|sailboat|boat,resort,sea,yacht|3|
🛶|canoe|boat|3|
🚤|speedboat|boat|3|
🛳️|passenger ship|passenger,ship|3|
⛴️|ferry|boat,passenger|3|
🛥️|motor boat|boat,motorboat|3|
🚢|ship|boat,passenger|3|
✈️|airplane|aeroplane|3|
🛩️|small airplane|aeroplane,airplane|3|
🛫|airplane departure|aeroplane,airplane,check-in,departure,departures|3|
🛬|airplane arrival|aeroplane,airplane,arrivals,arriving,landing|3|
🪂|parachute|hang-glide,parasail,skydive|3|
💺|seat|chair|3|
🚁|helicopter|vehicle|3|
🚟|suspension railway|railway,suspension|3|
🚠|mountain cableway|cable,gondola,mountain|3|
🚡|aerial tramway|aerial,cable,car,gondola,tramway|3|
🛰️|satellite|space|3|
🚀|rocket|space|3|
🛸|flying saucer|ufo|3|
🛎️|bellhop bell|bell,bellhop,hotel|3|
🧳|luggage|packing,travel|3|
⌛️|hourglass done|sand,timer|3|
⏳️|hourglass not done|hourglass,sand,timer|3|
⌚️|watch|clock|3|
⏰|alarm clock|alarm,clock|3|
⏱️|stopwatch|clock|3|
⏲️|timer clock|clock,timer|3|
🕰️|mantelpiece clock|clock|3|
🕛️|twelve o’clock|00,12,12:00,clock,o’clock,twelve|3|
🕧️|twelve-thirty|12,12:30,clock,thirty,twelve|3|
🕐️|one o’clock|00,1,1:00,clock,one,o’clock|3|
🕜️|one-thirty|1,1:30,clock,one,thirty|3|
🕑️|two o’clock|00,2,2:00,clock,o’clock,two|3|
🕝️|two-thirty|2,2:30,clock,thirty,two|3|
🕒️|three o’clock|00,3,3:00,clock,o’clock,three|3|
🕞️|three-thirty|3,3:30,clock,thirty,three|3|
🕓️|four o’clock|00,4,4:00,clock,four,o’clock|3|
🕟️|four-thirty|4,4:30,clock,four,thirty|3|
🕔️|five o’clock|00,5,5:00,clock,five,o’clock|3|
🕠️|five-thirty|5,5:30,clock,five,thirty|3|
🕕️|six o’clock|00,6,6:00,clock,o’clock,six|3|
🕡️|six-thirty|6,6:30,clock,six,thirty|3|
🕖️|seven o’clock|00,7,7:00,clock,o’clock,seven|3|
🕢️|seven-thirty|7,7:30,clock,seven,thirty|3|
🕗️|eight o’clock|00,8,8:00,clock,eight,o’clock|3|
🕣️|eight-thirty|8,8:30,clock,eight,thirty|3|
🕘️|nine o’clock|00,9,9:00,clock,nine,o’clock|3|
🕤️|nine-thirty|9,9:30,clock,nine,thirty|3|
🕙️|ten o’clock|00,10,10:00,clock,o’clock,ten|3|
🕥️|ten-thirty|10,10:30,clock,ten,thirty|3|
🕚️|eleven o’clock|00,11,11:00,clock,eleven,o’clock|3|
🕦️|eleven-thirty|11,11:30,clock,eleven,thirty|3|
🌑|new moon|dark,moon|3|
🌒|waxing crescent moon|crescent,moon,waxing|3|
🌓|first quarter moon|moon,quarter|3|
🌔|waxing gibbous moon|gibbous,moon,waxing|3|
🌕️|full moon|full,moon|3|
🌖|waning gibbous moon|gibbous,moon,waning|3|
🌗|last quarter moon|moon,quarter|3|
🌘|waning crescent moon|crescent,moon,waning|3|
🌙|crescent moon|crescent,moon|3|
🌚|new moon face|face,moon|3|
🌛|first quarter moon face|face,moon,quarter|3|
🌜️|last quarter moon face|face,moon,quarter|3|
🌡️|thermometer|weather|3|
☀️|sun|bright,rays,sunny|3|
🌝|full moon face|bright,face,full,moon|3|
🌞|sun with face|bright,face,sun|3|
🪐|ringed planet|saturn,saturnine|3|
⭐️|star|star|3|
🌟|glowing star|glittery,glow,shining,sparkle,star|3|
🌠|shooting star|falling,shooting,star|3|
🌌|milky way|space|3|
☁️|cloud|weather|3|
⛅️|sun behind cloud|cloud,sun|3|
⛈️|cloud with lightning and rain|cloud,rain,thunder|3|
🌤️|sun behind small cloud|cloud,sun|3|
🌥️|sun behind large cloud|cloud,sun|3|
🌦️|sun behind rain cloud|cloud,rain,sun|3|
🌧️|cloud with rain|cloud,rain|3|
🌨️|cloud with snow|cloud,cold,snow|3|
🌩️|cloud with lightning|cloud,lightning|3|
🌪️|tornado|cloud,whirlwind|3|
🌫️|fog|cloud|3|
🌬️|wind face|blow,cloud,face,wind|3|
🌀|cyclone|dizzy,hurricane,twister,typhoon|3|
🌈|rainbow|rain|3|
🌂|closed umbrella|clothing,rain,umbrella|3|
☂️|umbrella|clothing,rain|3|
☔️|umbrella with rain drops|clothing,drop,rain,umbrella|3|
⛱️|umbrella on ground|rain,sun,umbrella|3|
⚡️|high voltage|danger,electric,lightning,voltage,zap|3|
❄️|snowflake|cold,snow|3|
☃️|snowman|cold,snow|3|
⛄️|snowman without snow|cold,snow,snowman|3|
☄️|comet|space|3|
🔥|fire|flame,tool|3|
💧|droplet|cold,comic,drop,sweat|3|
🌊|water wave|ocean,water,wave|3|
🎃|jack-o-lantern|celebration,halloween,jack,lantern|4|
🎄|Christmas tree|celebration,christmas,tree|4|
🎆|fireworks|celebration|4|
🎇|sparkler|celebration,fireworks,sparkle|4|
🧨|firecracker|dynamite,explosive,fireworks|4|
✨|sparkles|*,sparkle,star|4|
🎈|balloon|celebration|4|
🎉|party popper|celebration,party,popper,tada|4|
🎊|confetti ball|ball,celebration,confetti|4|
🎋|tanabata tree|banner,celebration,japanese,tree|4|
🎍|pine decoration|bamboo,celebration,japanese,pine|4|
🎎|Japanese dolls|celebration,doll,festival,japanese,japanese dolls|4|
🎏|carp streamer|carp,celebration,streamer|4|
🎐|wind chime|bell,celebration,chime,wind|4|
🎑|moon viewing ceremony|celebration,ceremony,moon|4|
🧧|red envelope|gift,good luck,hóngbāo,lai see,money|4|
🎀|ribbon|celebration|4|
🎁|wrapped gift|box,celebration,gift,present,wrapped|4|
🎗️|reminder ribbon|celebration,reminder,ribbon|4|
🎟️|admission tickets|admission,ticket|4|
🎫|ticket|admission|4|
🎖️|military medal|celebration,medal,military|4|
🏆️|trophy|prize|4|
🏅|sports medal|medal|4|
🥇|1st place medal|first,gold,medal|4|
🥈|2nd place medal|medal,second,silver|4|
🥉|3rd place medal|bronze,medal,third|4|
⚽️|soccer ball|ball,football,soccer|4|
⚾️|baseball|ball|4|
🥎|softball|ball,glove,underarm|4|
🏀|basketball|ball,hoop|4|
🏐|volleyball|ball,game|4|
🏈|american football|american,ball,football|4|
🏉|rugby football|ball,football,rugby|4|
🎾|tennis|ball,racquet|4|
🥏|flying disc|ultimate|4|
🎳|bowling|ball,game|4|
🏏|cricket game|ball,bat,game|4|
🏑|field hockey|ball,field,game,hockey,stick|4|
🏒|ice hockey|game,hockey,ice,puck,stick|4|
🥍|lacrosse|ball,goal,stick|4|
🏓|ping pong|ball,bat,game,paddle,table tennis|4|
🏸|badminton|birdie,game,racquet,shuttlecock|4|
🥊|boxing glove|boxing,glove|4|
🥋|martial arts uniform|judo,karate,martial arts,taekwondo,uniform|4|
🥅|goal net|goal,net|4|
⛳️|flag in hole|golf,hole|4|
⛸️|ice skate|ice,skate|4|
🎣|fishing pole|fish,pole|4|
🤿|diving mask|diving,scuba,snorkeling|4|
🎽|running shirt|athletics,running,sash,shirt|4|
🎿|skis|ski,snow|4|
🛷|sled|sledge,sleigh|4|
🥌|curling stone|game,rock|4|
🎯|bullseye|dart,direct hit,game,hit,target|4|
🪀|yo-yo|fluctuate,toy|4|
🪁|kite|fly,soar|4|
🔫|water pistol|gun,handgun,pistol,revolver,tool,water|4|
🎱|pool 8 ball|8,ball,billiard,eight,game|4|
🔮|crystal ball|ball,crystal,fairy tale,fantasy,fortune,tool|4|
🪄|magic wand|magic,witch,wizard|4|
🎮️|video game|controller,game|4|
🕹️|joystick|game,video game|4|
🎰|slot machine|game,slot|4|
🎲|game die|dice,die,game|4|
🧩|puzzle piece|clue,interlocking,jigsaw,piece,puzzle|4|
🧸|teddy bear|plaything,plush,stuffed,toy|4|
🪅|piñata|celebration,party|4|
🪩|mirror ball|dance,disco,glitter,party|4|
🪆|nesting dolls|doll,nesting,russia|4|
♠️|spade suit|card,game|4|
♥️|heart suit|card,game|4|
♦️|diamond suit|card,game|4|
♣️|club suit|card,game|4|
♟️|chess pawn|chess,dupe,expendable|4|
🃏|joker|card,game,wildcard|4|
🀄️|mahjong red dragon|game,mahjong,red|4|
🎴|flower playing cards|card,flower,game,japanese,playing|4|
🎭️|performing arts|art,mask,performing,theater,theatre|4|
🖼️|framed picture|art,frame,museum,painting,picture|4|
🎨|artist palette|art,museum,painting,palette|4|
🧵|thread|needle,sewing,spool,string|4|
🪡|sewing needle|embroidery,needle,sewing,stitches,sutures,tailoring|4|
🧶|yarn|ball,crochet,knit|4|
🪢|knot|rope,tangled,tie,twine,twist|4|
👓️|glasses|clothing,eye,eyeglasses,eyewear|5|
🕶️|sunglasses|dark,eye,eyewear,glasses|5|
🥽|goggles|eye protection,swimming,welding|5|
🥼|lab coat|doctor,experiment,scientist|5|
🦺|safety vest|emergency,safety,vest|5|
👔|necktie|clothing,tie|5|
👕|t-shirt|clothing,shirt,tshirt|5|
👖|jeans|clothing,pants,trousers|5|
🧣|scarf|neck|5|
🧤|gloves|hand|5|
🧥|coat|jacket|5|
🧦|socks|stocking|5|
👗|dress|clothing|5|
👘|kimono|clothing|5|
🥻|sari|clothing,dress|5|
🩱|one-piece swimsuit|bathing suit|5|
🩲|briefs|bathing suit,one-piece,swimsuit,underwear|5|
🩳|shorts|bathing suit,pants,underwear|5|
👙|bikini|clothing,swim|5|
👚|woman’s clothes|clothing,woman|5|
🪭|folding hand fan|cooling,dance,fan,flutter,hot,shy|5|
👛|purse|clothing,coin|5|
👜|handbag|bag,clothing,purse|5|
👝|clutch bag|bag,clothing,pouch|5|
🛍️|shopping bags|bag,hotel,shopping|5|
🎒|backpack|bag,rucksack,satchel,school|5|
🩴|thong sandal|beach sandals,sandals,thong sandals,thongs,zōri|5|
👞|man’s shoe|clothing,man,shoe|5|
👟|running shoe|athletic,clothing,shoe,sneaker|5|
🥾|hiking boot|backpacking,boot,camping,hiking|5|
🥿|flat shoe|ballet flat,slip-on,slipper|5|
👠|high-heeled shoe|clothing,heel,shoe,woman|5|
👡|woman’s sandal|clothing,sandal,shoe,woman|5|
🩰|ballet shoes|ballet,dance|5|
👢|woman’s boot|boot,clothing,shoe,woman|5|
🪮|hair pick|afro,comb,hair,pick|5|
👑|crown|clothing,king,queen|5|
👒|woman’s hat|clothing,hat,woman|5|
🎩|top hat|clothing,hat,top,tophat|5|
🎓️|graduation cap|cap,celebration,clothing,graduation,hat|5|
🧢|billed cap|baseball cap|5|
🪖|military helmet|army,helmet,military,soldier,warrior|5|
⛑️|rescue worker’s helmet|aid,cross,face,hat,helmet|5|
📿|prayer beads|beads,clothing,necklace,prayer,religion|5|
💄|lipstick|cosmetics,makeup|5|
💍|ring|diamond|5|
💎|gem stone|diamond,gem,jewel|5|
🔇|muted speaker|mute,quiet,silent,speaker|5|
🔈️|speaker low volume|soft|5|
🔉|speaker medium volume|medium|5|
🔊|speaker high volume|loud|5|
📢|loudspeaker|loud,public address|5|
📣|megaphone|cheering|5|
📯|postal horn|horn,post,postal|5|
🔔|bell|bell|5|
🔕|bell with slash|bell,forbidden,mute,quiet,silent|5|
🎼|musical score|music,score|5|
🎵|musical note|music,note|5|
🎶|musical notes|music,note,notes|5|
🎙️|studio microphone|mic,microphone,music,studio|5|
🎚️|level slider|level,music,slider|5|
🎛️|control knobs|control,knobs,music|5|
🎤|microphone|karaoke,mic|5|
🎧️|headphone|earbud|5|
📻️|radio|video|5|
🎷|saxophone|instrument,music,sax|5|
🪗|accordion|concertina,squeeze box|5|
🎸|guitar|instrument,music|5|
🎹|musical keyboard|instrument,keyboard,music,piano|5|
🎺|trumpet|instrument,music|5|
🎻|violin|instrument,music|5|
🪕|banjo|music,stringed|5|
🥁|drum|drumsticks,music|5|
🪘|long drum|beat,conga,drum,rhythm|5|
🪇|maracas|instrument,music,percussion,rattle,shake|5|
🪈|flute|fife,music,pipe,recorder,woodwind|5|
📱|mobile phone|cell,mobile,phone,telephone|5|
📲|mobile phone with arrow|arrow,cell,mobile,phone,receive|5|
☎️|telephone|phone|5|
📞|telephone receiver|phone,receiver,telephone|5|
📟️|pager|pager|5|
📠|fax machine|fax|5|
🔋|battery|battery|5|
🪫|low battery|electronic,low energy|5|
🔌|electric plug|electric,electricity,plug|5|
💻️|laptop|computer,pc,personal|5|
🖥️|desktop computer|computer,desktop|5|
🖨️|printer|computer|5|
⌨️|keyboard|computer|5|
🖱️|computer mouse|computer|5|
🖲️|trackball|computer|5|
💽|computer disk|computer,disk,minidisk,optical|5|
💾|floppy disk|computer,disk,floppy|5|
💿️|optical disk|cd,computer,disk,optical|5|
📀|dvd|blu-ray,computer,disk,optical|5|
🧮|abacus|calculation|5|
🎥|movie camera|camera,cinema,movie|5|
🎞️|film frames|cinema,film,frames,movie|5|
📽️|film projector|cinema,film,movie,projector,video|5|
🎬️|clapper board|clapper,movie|5|
📺️|television|tv,video|5|
📷️|camera|video|5|
📸|camera with flash|camera,flash,video|5|
📹️|video camera|camera,video|5|
📼|videocassette|tape,vhs,video|5|
🔍️|magnifying glass tilted left|glass,magnifying,search,tool|5|
🔎|magnifying glass tilted right|glass,magnifying,search,tool|5|
🕯️|candle|light|5|
💡|light bulb|bulb,comic,electric,idea,light|5|
🔦|flashlight|electric,light,tool,torch|5|
🏮|red paper lantern|bar,lantern,light,red|5|
🪔|diya lamp|diya,lamp,oil|5|
📔|notebook with decorative cover|book,cover,decorated,notebook|5|
📕|closed book|book,closed|5|
📖|open book|book,open|5|
📗|green book|book,green|5|
📘|blue book|blue,book|5|
📙|orange book|book,orange|5|
📚️|books|book|5|
📓|notebook|notebook|5|
📒|ledger|notebook|5|
📃|page with curl|curl,document,page|5|
📜|scroll|paper|5|
📄|page facing up|document,page|5|
📰|newspaper|news,paper|5|
🗞️|rolled-up newspaper|news,newspaper,paper,rolled|5|
📑|bookmark tabs|bookmark,mark,marker,tabs|5|
🔖|bookmark|mark|5|
🏷️|label|label|5|
💰️|money bag|bag,dollar,money,moneybag|5|
🪙|coin|gold,metal,money,silver,treasure|5|
💴|yen banknote|banknote,bill,currency,money,note,yen|5|
💵|dollar banknote|banknote,bill,currency,dollar,money,note|5|
💶|euro banknote|banknote,bill,currency,euro,money,note|5|
💷|pound banknote|banknote,bill,currency,money,note,pound|5|
💸|money with wings|banknote,bill,fly,money,wings|5|
💳️|credit card|card,credit,money|5|
🧾|receipt|accounting,bookkeeping,evidence,proof|5|
💹|chart increasing with yen|chart,graph,growth,money,yen|5|
✉️|envelope|email,letter|5|
📧|e-mail|email,letter,mail|5|
📨|incoming envelope|e-mail,email,envelope,incoming,letter,receive|5|
📩|envelope with arrow|arrow,e-mail,email,envelope,outgoing|5|
📤️|outbox tray|box,letter,mail,outbox,sent,tray|5|
📥️|inbox tray|box,inbox,letter,mail,receive,tray|5|
📦️|package|box,parcel|5|
📫️|closed mailbox with raised flag|closed,mail,mailbox,postbox|5|
📪️|closed mailbox with lowered flag|closed,lowered,mail,mailbox,postbox|5|
📬️|open mailbox with raised flag|mail,mailbox,open,postbox|5|
📭️|open mailbox with lowered flag|lowered,mail,mailbox,open,postbox|5|
📮|postbox|mail,mailbox|5|
🗳️|ballot box with ballot|ballot,box|5|
✏️|pencil|pencil|5|
✒️|black nib|nib,pen|5|
🖋️|fountain pen|fountain,pen|5|
🖊️|pen|ballpoint|5|
🖌️|paintbrush|painting|5|
🖍️|crayon|crayon|5|
📝|memo|pencil|5|
💼|briefcase|briefcase|5|
📁|file folder|file,folder|5|
📂|open file folder|file,folder,open|5|
🗂️|card index dividers|card,dividers,index|5|
📅|calendar|date|5|
📆|tear-off calendar|calendar|5|
🗒️|spiral notepad|note,pad,spiral|5|
🗓️|spiral calendar|calendar,pad,spiral|5|
📇|card index|card,index,rolodex|5|
📈|chart increasing|chart,graph,growth,trend,upward|5|
📉|chart decreasing|chart,down,graph,trend|5|
📊|bar chart|bar,chart,graph|5|
📋️|clipboard|clipboard|5|
📌|pushpin|pin|5|
📍|round pushpin|pin,pushpin|5|
📎|paperclip|paperclip|5|
🖇️|linked paperclips|link,paperclip|5|
📏|straight ruler|ruler,straight edge|5|
📐|triangular ruler|ruler,set,triangle|5|
✂️|scissors|cutting,tool|5|
🗃️|card file box|box,card,file|5|
🗄️|file cabinet|cabinet,file,filing|5|
🗑️|wastebasket|wastebasket|5|
🔒️|locked|closed|5|
🔓️|unlocked|lock,open,unlock|5|
🔏|locked with pen|ink,lock,nib,pen,privacy|5|
🔐|locked with key|closed,key,lock,secure|5|
🔑|key|lock,password|5|
🗝️|old key|clue,key,lock,old|5|
🔨|hammer|tool|5|
🪓|axe|chop,hatchet,split,wood|5|
⛏️|pick|mining,tool|5|
⚒️|hammer and pick|hammer,pick,tool|5|
🛠️|hammer and wrench|hammer,spanner,tool,wrench|5|
🗡️|dagger|knife,weapon|5|
⚔️|crossed swords|crossed,swords,weapon|5|
💣️|bomb|comic|5|
🪃|boomerang|rebound,repercussion|5|
🏹|bow and arrow|archer,arrow,bow,sagittarius,zodiac|5|
🛡️|shield|weapon|5|
🪚|carpentry saw|carpenter,lumber,saw,tool|5|
🔧|wrench|spanner,tool|5|
🪛|screwdriver|screw,tool|5|
🔩|nut and bolt|bolt,nut,tool|5|
⚙️|gear|cog,cogwheel,tool|5|
🗜️|clamp|compress,tool,vice|5|
⚖️|balance scale|balance,justice,libra,scale,zodiac|5|
🦯|white cane|accessibility,blind|5|
🔗|link|link|5|
⛓️|chains|chain|5|
🪝|hook|catch,crook,curve,ensnare,selling point|5|
🧰|toolbox|chest,mechanic,tool|5|
🧲|magnet|attraction,horseshoe,magnetic|5|
🪜|ladder|climb,rung,step|5|
⚗️|alembic|chemistry,tool|5|
🧪|test tube|chemist,chemistry,experiment,lab,science|5|
🧫|petri dish|bacteria,biologist,biology,culture,lab|5|
🧬|dna|biologist,evolution,gene,genetics,life|5|
🔬|microscope|science,tool|5|
🔭|telescope|science,tool|5|
📡|satellite antenna|antenna,dish,satellite|5|
💉|syringe|medicine,needle,shot,sick|5|
🩸|drop of blood|bleed,blood donation,injury,medicine,menstruation|5|
💊|pill|doctor,medicine,sick|5|
🩹|adhesive bandage|bandage|5|
🩼|crutch|cane,disability,hurt,mobility aid,stick|5|
🩺|stethoscope|doctor,heart,medicine|5|
🩻|x-ray|bones,doctor,medical,skeleton|5|
🚪|door|door|5|
🛗|elevator|accessibility,hoist,lift|5|
🪞|mirror|reflection,reflector,speculum|5|
🪟|window|frame,fresh air,opening,transparent,view|5|
🛏️|bed|hotel,sleep|5|
🛋️|couch and lamp|couch,hotel,lamp|5|
🪑|chair|seat,sit|5|
🚽|toilet|toilet|5|
🪠|plunger|force cup,plumber,suction,toilet|5|
🚿|shower|water|5|
🛁|bathtub|bath|5|
🪤|mouse trap|bait,mousetrap,snare,trap|5|
🪒|razor|sharp,shave|5|
🧴|lotion bottle|lotion,moisturizer,shampoo,sunscreen|5|
🧷|safety pin|diaper,punk rock|5|
🧹|broom|cleaning,sweeping,witch|5|
🧺|basket|farming,laundry,picnic|5|
🧻|roll of paper|paper towels,toilet paper|5|
🪣|bucket|cask,pail,vat|5|
🧼|soap|bar,bathing,cleaning,lather,soapdish|5|
🫧|bubbles|burp,clean,soap,underwater|5|
🪥|toothbrush|bathroom,brush,clean,dental,hygiene,teeth|5|
🧽|sponge|absorbing,cleaning,porous|5|
🧯|fire extinguisher|extinguish,fire,quench|5|
🛒|shopping cart|cart,shopping,trolley|5|
🚬|cigarette|smoking|5|
⚰️|coffin|death|5|
🪦|headstone|cemetery,grave,graveyard,tombstone|5|
⚱️|funeral urn|ashes,death,funeral,urn|5|
🧿|nazar amulet|bead,charm,evil-eye,nazar,talisman|5|
🪬|hamsa|amulet,fatima,hand,mary,miriam,protection|5|
🗿|moai|face,moyai,statue|5|
🪧|placard|demonstration,picket,protest,sign|5|
🪪|identification card|credentials,id,license,security|5|
🏧|ATM sign|atm,atm sign,automated,bank,teller|6|
🚮|litter in bin sign|litter,litter bin|6|
🚰|potable water|drinking,potable,water|6|
♿️|wheelchair symbol|access|6|
🚹️|men’s room|bathroom,lavatory,man,restroom,toilet,wc|6|
🚺️|women’s room|bathroom,lavatory,restroom,toilet,wc,woman|6|
🚻|restroom|bathroom,lavatory,toilet,wc|6|
🚼️|baby symbol|baby,changing|6|
🚾|water closet|bathroom,closet,lavatory,restroom,toilet,water|6|
🛂|passport control|control,passport|6|
🛃|customs|customs|6|
🛄|baggage claim|baggage,claim|6|
🛅|left luggage|baggage,locker,luggage|6|
⚠️|warning|warning|6|
🚸|children crossing|child,crossing,pedestrian,traffic|6|
⛔️|no entry|entry,forbidden,no,not,prohibited,traffic|6|
🚫|prohibited|entry,forbidden,no,not|6|
🚳|no bicycles|bicycle,bike,forbidden,no,prohibited|6|
🚭️|no smoking|forbidden,no,not,prohibited,smoking|6|
🚯|no littering|forbidden,litter,no,not,prohibited|6|
🚱|non-potable water|non-drinking,non-potable,water|6|
🚷|no pedestrians|forbidden,no,not,pedestrian,prohibited|6|
📵|no mobile phones|cell,forbidden,mobile,no,phone|6|
🔞|no one under eighteen|18,age restriction,eighteen,prohibited,underage|6|
☢️|radioactive|sign|6|
☣️|biohazard|sign|6|
⬆️|up arrow|arrow,cardinal,direction,north|6|
↗️|up-right arrow|arrow,direction,intercardinal,northeast|6|
➡️|right arrow|arrow,cardinal,direction,east|6|
↘️|down-right arrow|arrow,direction,intercardinal,southeast|6|
⬇️|down arrow|arrow,cardinal,direction,down,south|6|
↙️|down-left arrow|arrow,direction,intercardinal,southwest|6|
⬅️|left arrow|arrow,cardinal,direction,west|6|
↖️|up-left arrow|arrow,direction,intercardinal,northwest|6|
↕️|up-down arrow|arrow|6|
↔️|left-right arrow|arrow|6|
↩️|right arrow curving left|arrow|6|
↪️|left arrow curving right|arrow|6|
⤴️|right arrow curving up|arrow|6|
⤵️|right arrow curving down|arrow,down|6|
🔃|clockwise vertical arrows|arrow,clockwise,reload|6|
🔄|counterclockwise arrows button|anticlockwise,arrow,counterclockwise,withershins|6|
🔙|BACK arrow|arrow,back|6|
🔚|END arrow|arrow,end|6|
🔛|ON! arrow|arrow,mark,on,on!|6|
🔜|SOON arrow|arrow,soon|6|
🔝|TOP arrow|arrow,top,up|6|
🛐|place of worship|religion,worship|6|
⚛️|atom symbol|atheist,atom|6|
🕉️|om|hindu,religion|6|
✡️|star of David|david,jew,jewish,religion,star,star of david|6|
☸️|wheel of dharma|buddhist,dharma,religion,wheel|6|
☯️|yin yang|religion,tao,taoist,yang,yin|6|
✝️|latin cross|christian,cross,religion|6|
☦️|orthodox cross|christian,cross,religion|6|
☪️|star and crescent|islam,muslim,religion|6|
☮️|peace symbol|peace|6|
🕎|menorah|candelabrum,candlestick,religion|6|
🔯|dotted six-pointed star|fortune,star|6|
🪯|khanda|religion,sikh|6|
♈️|Aries|aries,ram,zodiac|6|
♉️|Taurus|bull,ox,taurus,zodiac|6|
♊️|Gemini|gemini,twins,zodiac|6|
♋️|Cancer|cancer,crab,zodiac|6|
♌️|Leo|leo,lion,zodiac|6|
♍️|Virgo|virgo,zodiac|6|
♎️|Libra|balance,justice,libra,scales,zodiac|6|
♏️|Scorpio|scorpio,scorpion,scorpius,zodiac|6|
♐️|Sagittarius|archer,sagittarius,zodiac|6|
♑️|Capricorn|capricorn,goat,zodiac|6|
♒️|Aquarius|aquarius,bearer,water,zodiac|6|
♓️|Pisces|fish,pisces,zodiac|6|
⛎|Ophiuchus|bearer,ophiuchus,serpent,snake,zodiac|6|
🔀|shuffle tracks button|arrow,crossed|6|
🔁|repeat button|arrow,clockwise,repeat|6|
🔂|repeat single button|arrow,clockwise,once|6|
▶️|play button|arrow,play,right,triangle|6|
⏩️|fast-forward button|arrow,double,fast,forward|6|
⏭️|next track button|arrow,next scene,next track,triangle|6|
⏯️|play or pause button|arrow,pause,play,right,triangle|6|
◀️|reverse button|arrow,left,reverse,triangle|6|
⏪️|fast reverse button|arrow,double,rewind|6|
⏮️|last track button|arrow,previous scene,previous track,triangle|6|
🔼|upwards button|arrow,button|6|
⏫|fast up button|arrow,double|6|
🔽|downwards button|arrow,button,down|6|
⏬|fast down button|arrow,double,down|6|
⏸️|pause button|bar,double,pause,vertical|6|
⏹️|stop button|square,stop|6|
⏺️|record button|circle,record|6|
⏏️|eject button|eject|6|
🎦|cinema|camera,film,movie|6|
🔅|dim button|brightness,dim,low|6|
🔆|bright button|bright,brightness|6|
📶|antenna bars|antenna,bar,cell,mobile,phone|6|
🛜|wireless|computer,internet,network|6|
📳|vibration mode|cell,mobile,mode,phone,telephone,vibration|6|
📴|mobile phone off|cell,mobile,off,phone,telephone|6|
♀️|female sign|woman|6|
♂️|male sign|man|6|
⚧️|transgender symbol|transgender|6|
✖️|multiply|cancel,multiplication,sign,x,×|6|
➕|plus|+,math,sign|6|
➖|minus|-,math,sign,−|6|
➗|divide|division,math,sign,÷|6|
🟰|heavy equals sign|equality,math|6|
♾️|infinity|forever,unbounded,universal|6|
‼️|double exclamation mark|!,!!,bangbang,exclamation,mark|6|
⁉️|exclamation question mark|!,!?,?,exclamation,interrobang,mark|6|
❓️|red question mark|?,mark,punctuation,question|6|
❔|white question mark|?,mark,outlined,punctuation,question|6|
❕|white exclamation mark|!,exclamation,mark,outlined,punctuation|6|
❗️|red exclamation mark|!,exclamation,mark,punctuation|6|
〰️|wavy dash|dash,punctuation,wavy|6|
💱|currency exchange|bank,currency,exchange,money|6|
💲|heavy dollar sign|currency,dollar,money|6|
⚕️|medical symbol|aesculapius,medicine,staff|6|
♻️|recycling symbol|recycle|6|
⚜️|fleur-de-lis|fleur-de-lis|6|
🔱|trident emblem|anchor,emblem,ship,tool,trident|6|
📛|name badge|badge,name|6|
🔰|Japanese symbol for beginner|beginner,chevron,japanese,japanese symbol for beginner,leaf|6|
⭕️|hollow red circle|circle,large,o,red|6|
✅|check mark button|button,check,mark,✓|6|
☑️|check box with check|box,check,✓|6|
✔️|check mark|check,mark,✓|6|
❌|cross mark|cancel,cross,mark,multiplication,multiply,x|6|
❎|cross mark button|mark,square,x,×|6|
➰|curly loop|curl,loop|6|
➿|double curly loop|curl,double,loop|6|
〽️|part alternation mark|mark,part|6|
✳️|eight-spoked asterisk|*,asterisk|6|
✴️|eight-pointed star|*,star|6|
❇️|sparkle|*|6|
©️|copyright|c|6|
®️|registered|r|6|
™️|trade mark|mark,tm,trademark|6|
#️⃣|keycap: #|keycap|6|
*️⃣|keycap: *|keycap|6|
0️⃣|keycap: 0|keycap|6|
1️⃣|keycap: 1|keycap|6|
2️⃣|keycap: 2|keycap|6|
3️⃣|keycap: 3|keycap|6|
4️⃣|keycap: 4|keycap|6|
5️⃣|keycap: 5|keycap|6|
6️⃣|keycap: 6|keycap|6|
7️⃣|keycap: 7|keycap|6|
8️⃣|keycap: 8|keycap|6|
9️⃣|keycap: 9|keycap|6|
🔟|keycap: 10|keycap|6|
🔠|input latin uppercase|abcd,input,latin,letters,uppercase|6|
🔡|input latin lowercase|abcd,input,latin,letters,lowercase|6|
🔢|input numbers|1234,input,numbers|6|
🔣|input symbols|input,〒♪&%|6|
🔤|input latin letters|abc,alphabet,input,latin,letters|6|
🅰️|A button (blood type)|a,a button (blood type),blood type|6|
🆎|AB button (blood type)|ab,ab button (blood type),blood type|6|
🅱️|B button (blood type)|b,b button (blood type),blood type|6|
🆑|CL button|cl,cl button|6|
🆒|COOL button|cool,cool button|6|
🆓|FREE button|free,free button|6|
ℹ️|information|i|6|
🆔|ID button|id,id button,identity|6|
Ⓜ️|circled M|circle,circled m,m|6|
🆕|NEW button|new,new button|6|
🆖|NG button|ng,ng button|6|
🅾️|O button (blood type)|blood type,o,o button (blood type)|6|
🆗|OK button|ok,ok button|6|
🅿️|P button|p,p button,parking|6|
🆘|SOS button|help,sos,sos button|6|
🆙|UP! button|mark,up,up!,up! button|6|
🆚|VS button|versus,vs,vs button|6|
🈁|Japanese “here” button|japanese,japanese “here” button,katakana,“here”,ココ|6|
🈂️|Japanese “service charge” button|japanese,japanese “service charge” button,katakana,“service charge”,サ|6|
🈷️|Japanese “monthly amount” button|ideograph,japanese,japanese “monthly amount” button,“monthly amount”,month|6|
🈶|Japanese “not free of charge” button|ideograph,japanese,japanese “not free of charge” button,“not free of charge”,have|6|
🈯️|Japanese “reserved” button|ideograph,japanese,japanese “reserved” button,“reserved”,point|6|
🉐|Japanese “bargain” button|ideograph,japanese,japanese “bargain” button,“bargain”,get|6|
🈹|Japanese “discount” button|ideograph,japanese,japanese “discount” button,“discount”,cut|6|
🈚️|Japanese “free of charge” button|ideograph,japanese,japanese “free of charge” button,“free of charge”,nothing|6|
🈲|Japanese “prohibited” button|ideograph,japanese,japanese “prohibited” button,“prohibited”,forbidden|6|
🉑|Japanese “acceptable” button|ideograph,japanese,japanese “acceptable” button,“acceptable”,ok|6|
🈸|Japanese “application” button|ideograph,japanese,japanese “application” button,“application”,apply|6|
🈴|Japanese “passing grade” button|ideograph,japanese,japanese “passing grade” button,“passing grade”,pass|6|
🈳|Japanese “vacancy” button|ideograph,japanese,japanese “vacancy” button,“vacancy”,empty|6|
㊗️|Japanese “congratulations” button|ideograph,japanese,japanese “congratulations” button,“congratulations”,celebrate|6|
㊙️|Japanese “secret” button|ideograph,japanese,japanese “secret” button,“secret”,private|6|
🈺|Japanese “open for business” button|ideograph,japanese,japanese “open for business” button,“open for business”,business|6|
🈵|Japanese “no vacancy” button|ideograph,japanese,japanese “no vacancy” button,“no vacancy”,full|6|
🔴|red circle|circle,geometric,red|6|
🟠|orange circle|circle,orange|6|
🟡|yellow circle|circle,yellow|6|
🟢|green circle|circle,green|6|
🔵|blue circle|blue,circle,geometric|6|
🟣|purple circle|circle,purple|6|
🟤|brown circle|brown,circle|6|
⚫️|black circle|circle,geometric|6|
⚪️|white circle|circle,geometric|6|
🟥|red square|red,square|6|
🟧|orange square|orange,square|6|
🟨|yellow square|square,yellow|6|
🟩|green square|green,square|6|
🟦|blue square|blue,square|6|
🟪|purple square|purple,square|6|
🟫|brown square|brown,square|6|
⬛️|black large square|geometric,square|6|
⬜️|white large square|geometric,square|6|
◼️|black medium square|geometric,square|6|
◻️|white medium square|geometric,square|6|
◾️|black medium-small square|geometric,square|6|
◽️|white medium-small square|geometric,square|6|
▪️|black small square|geometric,square|6|
▫️|white small square|geometric,square|6|
🔶|large orange diamond|diamond,geometric,orange|6|
🔷|large blue diamond|blue,diamond,geometric|6|
🔸|small orange diamond|diamond,geometric,orange|6|
🔹|small blue diamond|blue,diamond,geometric|6|
🔺|red triangle pointed up|geometric,red|6|
🔻|red triangle pointed down|down,geometric,red|6|
💠|diamond with a dot|comic,diamond,geometric,inside|6|
🔘|radio button|button,geometric,radio|6|
🔳|white square button|button,geometric,outlined,square|6|
🔲|black square button|button,geometric,square|6|
🏁|chequered flag|checkered,chequered,racing|7|
🚩|triangular flag|post|7|
🎌|crossed flags|celebration,cross,crossed,japanese|7|
🏴|black flag|waving|7|
🏳️|white flag|waving|7|
🏳️‍🌈|rainbow flag|pride,rainbow|7|
🏳️‍⚧️|transgender flag|flag,light blue,pink,transgender,white|7|
🏴‍☠️|pirate flag|jolly roger,pirate,plunder,treasure|7|
🇦🇨|flag: Ascension Island|ac,flag|7|
🇦🇩|flag: Andorra|ad,flag|7|
🇦🇪|flag: United Arab Emirates|ae,flag|7|
🇦🇫|flag: Afghanistan|af,flag|7|
🇦🇬|flag: Antigua & Barbuda|ag,flag|7|
🇦🇮|flag: Anguilla|ai,flag|7|
🇦🇱|flag: Albania|al,flag|7|
🇦🇲|flag: Armenia|am,flag|7|
🇦🇴|flag: Angola|ao,flag|7|
🇦🇶|flag: Antarctica|aq,flag|7|
🇦🇷|flag: Argentina|ar,flag|7|
🇦🇸|flag: American Samoa|as,flag|7|
🇦🇹|flag: Austria|at,flag|7|
🇦🇺|flag: Australia|au,flag|7|
🇦🇼|flag: Aruba|aw,flag|7|
🇦🇽|flag: Åland Islands|ax,flag|7|
🇦🇿|flag: Azerbaijan|az,flag|7|
🇧🇦|flag: Bosnia & Herzegovina|ba,flag|7|
🇧🇧|flag: Barbados|bb,flag|7|
🇧🇩|flag: Bangladesh|bd,flag|7|
🇧🇪|flag: Belgium|be,flag|7|
🇧🇫|flag: Burkina Faso|bf,flag|7|
🇧🇬|flag: Bulgaria|bg,flag|7|
🇧🇭|flag: Bahrain|bh,flag|7|
🇧🇮|flag: Burundi|bi,flag|7|
🇧🇯|flag: Benin|bj,flag|7|
🇧🇱|flag: St. Barthélemy|bl,flag|7|
🇧🇲|flag: Bermuda|bm,flag|7|
🇧🇳|flag: Brunei|bn,flag|7|
🇧🇴|flag: Bolivia|bo,flag|7|
🇧🇶|flag: Caribbean Netherlands|bq,flag|7|
🇧🇷|flag: Brazil|br,flag|7|
🇧🇸|flag: Bahamas|bs,flag|7|
🇧🇹|flag: Bhutan|bt,flag|7|
🇧🇻|flag: Bouvet Island|bv,flag|7|
🇧🇼|flag: Botswana|bw,flag|7|
🇧🇾|flag: Belarus|by,flag|7|
🇧🇿|flag: Belize|bz,flag|7|
🇨🇦|flag: Canada|ca,flag|7|
🇨🇨|flag: Cocos (Keeling) Islands|cc,flag|7|
🇨🇩|flag: Congo - Kinshasa|cd,flag|7|
🇨🇫|flag: Central African Republic|cf,flag|7|
🇨🇬|flag: Congo - Brazzaville|cg,flag|7|
🇨🇭|flag: Switzerland|ch,flag|7|
🇨🇮|flag: Côte d’Ivoire|ci,flag|7|
🇨🇰|flag: Cook Islands|ck,flag|7|
🇨🇱|flag: Chile|cl,flag|7|
🇨🇲|flag: Cameroon|cm,flag|7|
🇨🇳|flag: China|cn,flag|7|
🇨🇴|flag: Colombia|co,flag|7|
🇨🇵|flag: Clipperton Island|cp,flag|7|
🇨🇷|flag: Costa Rica|cr,flag|7|
🇨🇺|flag: Cuba|cu,flag|7|
🇨🇻|flag: Cape Verde|cv,flag|7|
🇨🇼|flag: Curaçao|cw,flag|7|
🇨🇽|flag: Christmas Island|cx,flag|7|
🇨🇾|flag: Cyprus|cy,flag|7|
🇨🇿|flag: Czechia|cz,flag|7|
🇩🇪|flag: Germany|de,flag|7|
🇩🇬|flag: Diego Garcia|dg,flag|7|
🇩🇯|flag: Djibouti|dj,flag|7|
🇩🇰|flag: Denmark|dk,flag|7|
🇩🇲|flag: Dominica|dm,flag|7|
🇩🇴|flag: Dominican Republic|do,flag|7|
🇩🇿|flag: Algeria|dz,flag|7|
🇪🇦|flag: Ceuta & Melilla|ea,flag|7|
🇪🇨|flag: Ecuador|ec,flag|7|
🇪🇪|flag: Estonia|ee,flag|7|
🇪🇬|flag: Egypt|eg,flag|7|
🇪🇭|flag: Western Sahara|eh,flag|7|
🇪🇷|flag: Eritrea|er,flag|7|
🇪🇸|flag: Spain|es,flag|7|
🇪🇹|flag: Ethiopia|et,flag|7|
🇪🇺|flag: European Union|eu,flag|7|
🇫🇮|flag: Finland|fi,flag|7|
🇫🇯|flag: Fiji|fj,flag|7|
🇫🇰|flag: Falkland Islands|fk,flag|7|
🇫🇲|flag: Micronesia|fm,flag|7|
🇫🇴|flag: Faroe Islands|fo,flag|7|
🇫🇷|flag: France|fr,flag|7|
🇬🇦|flag: Gabon|ga,flag|7|
🇬🇧|flag: United Kingdom|gb,flag|7|
🇬🇩|flag: Grenada|gd,flag|7|
🇬🇪|flag: Georgia|ge,flag|7|
🇬🇫|flag: French Guiana|gf,flag|7|
🇬🇬|flag: Guernsey|gg,flag|7|
🇬🇭|flag: Ghana|gh,flag|7|
🇬🇮|flag: Gibraltar|gi,flag|7|
🇬🇱|flag: Greenland|gl,flag|7|
🇬🇲|flag: Gambia|gm,flag|7|
🇬🇳|flag: Guinea|gn,flag|7|
🇬🇵|flag: Guadeloupe|gp,flag|7|
🇬🇶|flag: Equatorial Guinea|gq,flag|7|
🇬🇷|flag: Greece|gr,flag|7|
🇬🇸|flag: South Georgia & South Sandwich Islands|gs,flag|7|
🇬🇹|flag: Guatemala|gt,flag|7|
🇬🇺|flag: Guam|gu,flag|7|
🇬🇼|flag: Guinea-Bissau|gw,flag|7|
🇬🇾|flag: Guyana|gy,flag|7|
🇭🇰|flag: Hong Kong SAR China|hk,flag|7|
🇭🇲|flag: Heard & McDonald Islands|hm,flag|7|
🇭🇳|flag: Honduras|hn,flag|7|
🇭🇷|flag: Croatia|hr,flag|7|
🇭🇹|flag: Haiti|ht,flag|7|
🇭🇺|flag: Hungary|hu,flag|7|
🇮🇨|flag: Canary Islands|ic,flag|7|
🇮🇩|flag: Indonesia|id,flag|7|
🇮🇪|flag: Ireland|ie,flag|7|
🇮🇱|flag: Israel|il,flag|7|
🇮🇲|flag: Isle of Man|im,flag|7|
🇮🇳|flag: India|in,flag|7|
🇮🇴|flag: British Indian Ocean Territory|io,flag|7|
🇮🇶|flag: Iraq|iq,flag|7|
🇮🇷|flag: Iran|ir,flag|7|
🇮🇸|flag: Iceland|is,flag|7|
🇮🇹|flag: Italy|it,flag|7|
🇯🇪|flag: Jersey|je,flag|7|
🇯🇲|flag: Jamaica|jm,flag|7|
🇯🇴|flag: Jordan|jo,flag|7|
🇯🇵|flag: Japan|jp,flag|7|
🇰🇪|flag: Kenya|ke,flag|7|
🇰🇬|flag: Kyrgyzstan|kg,flag|7|
🇰🇭|flag: Cambodia|kh,flag|7|
🇰🇮|flag: Kiribati|ki,flag|7|
🇰🇲|flag: Comoros|km,flag|7|
🇰🇳|flag: St. Kitts & Nevis|kn,flag|7|
🇰🇵|flag: North Korea|kp,flag|7|
🇰🇷|flag: South Korea|kr,flag|7|
🇰🇼|flag: Kuwait|kw,flag|7|
🇰🇾|flag: Cayman Islands|ky,flag|7|
🇰🇿|flag: Kazakhstan|kz,flag|7|
🇱🇦|flag: Laos|la,flag|7|
🇱🇧|flag: Lebanon|lb,flag|7|
🇱🇨|flag: St. Lucia|lc,flag|7|
🇱🇮|flag: Liechtenstein|li,flag|7|
🇱🇰|flag: Sri Lanka|lk,flag|7|
🇱🇷|flag: Liberia|lr,flag|7|
🇱🇸|flag: Lesotho|ls,flag|7|
🇱🇹|flag: Lithuania|lt,flag|7|
🇱🇺|flag: Luxembourg|lu,flag|7|
🇱🇻|flag: Latvia|lv,flag|7|
🇱🇾|flag: Libya|ly,flag|7|
🇲🇦|flag: Morocco|ma,flag|7|
🇲🇨|flag: Monaco|mc,flag|7|
🇲🇩|flag: Moldova|md,flag|7|
🇲🇪|flag: Montenegro|me,flag|7|
🇲🇫|flag: St. Martin|mf,flag|7|
🇲🇬|flag: Madagascar|mg,flag|7|
🇲🇭|flag: Marshall Islands|mh,flag|7|
🇲🇰|flag: North Macedonia|mk,flag|7|
🇲🇱|flag: Mali|ml,flag|7|
🇲🇲|flag: Myanmar (Burma)|mm,flag|7|
🇲🇳|flag: Mongolia|mn,flag|7|
🇲🇴|flag: Macao SAR China|mo,flag|7|
🇲🇵|flag: Northern Mariana Islands|mp,flag|7|
🇲🇶|flag: Martinique|mq,flag|7|
🇲🇷|flag: Mauritania|mr,flag|7|
🇲🇸|flag: Montserrat|ms,flag|7|
🇲🇹|flag: Malta|mt,flag|7|
🇲🇺|flag: Mauritius|mu,flag|7|
🇲🇻|flag: Maldives|mv,flag|7|
🇲🇼|flag: Malawi|mw,flag|7|
🇲🇽|flag: Mexico|mx,flag|7|
🇲🇾|flag: Malaysia|my,flag|7|
🇲🇿|flag: Mozambique|mz,flag|7|
🇳🇦|flag: Namibia|na,flag|7|
🇳🇨|flag: New Caledonia|nc,flag|7|
🇳🇪|flag: Niger|ne,flag|7|
🇳🇫|flag: Norfolk Island|nf,flag|7|
🇳🇬|flag: Nigeria|ng,flag|7|
🇳🇮|flag: Nicaragua|ni,flag|7|
🇳🇱|flag: Netherlands|nl,flag|7|
🇳🇴|flag: Norway|no,flag|7|
🇳🇵|flag: Nepal|np,flag|7|
🇳🇷|flag: Nauru|nr,flag|7|
🇳🇺|flag: Niue|nu,flag|7|
🇳🇿|flag: New Zealand|nz,flag|7|
🇴🇲|flag: Oman|om,flag|7|
🇵🇦|flag: Panama|pa,flag|7|
🇵🇪|flag: Peru|pe,flag|7|
🇵🇫|flag: French Polynesia|pf,flag|7|
🇵🇬|flag: Papua New Guinea|pg,flag|7|
🇵🇭|flag: Philippines|ph,flag|7|
🇵🇰|flag: Pakistan|pk,flag|7|
🇵🇱|flag: Poland|pl,flag|7|
🇵🇲|flag: St. Pierre & Miquelon|pm,flag|7|
🇵🇳|flag: Pitcairn Islands|pn,flag|7|
🇵🇷|flag: Puerto Rico|pr,flag|7|
🇵🇸|flag: Palestinian Territories|ps,flag|7|
🇵🇹|flag: Portugal|pt,flag|7|
🇵🇼|flag: Palau|pw,flag|7|
🇵🇾|flag: Paraguay|py,flag|7|
🇶🇦|flag: Qatar|qa,flag|7|
🇷🇪|flag: Réunion|re,flag|7|
🇷🇴|flag: Romania|ro,flag|7|
🇷🇸|flag: Serbia|rs,flag|7|
🇷🇺|flag: Russia|ru,flag|7|
🇷🇼|flag: Rwanda|rw,flag|7|
🇸🇦|flag: Saudi Arabia|sa,flag|7|
🇸🇧|flag: Solomon Islands|sb,flag|7|
🇸🇨|flag: Seychelles|sc,flag|7|
🇸🇩|flag: Sudan|sd,flag|7|
🇸🇪|flag: Sweden|se,flag|7|
🇸🇬|flag: Singapore|sg,flag|7|
🇸🇭|flag: St. Helena|sh,flag|7|
🇸🇮|flag: Slovenia|si,flag|7|
🇸🇯|flag: Svalbard & Jan Mayen|sj,flag|7|
🇸🇰|flag: Slovakia|sk,flag|7|
🇸🇱|flag: Sierra Leone|sl,flag|7|
🇸🇲|flag: San Marino|sm,flag|7|
🇸🇳|flag: Senegal|sn,flag|7|
🇸🇴|flag: Somalia|so,flag|7|
🇸🇷|flag: Suriname|sr,flag|7|
🇸🇸|flag: South Sudan|ss,flag|7|
🇸🇹|flag: São Tomé & Príncipe|st,flag|7|
🇸🇻|flag: El Salvador|sv,flag|7|
🇸🇽|flag: Sint Maarten|sx,flag|7|
🇸🇾|flag: Syria|sy,flag|7|
🇸🇿|flag: Eswatini|sz,flag|7|
🇹🇦|flag: Tristan da Cunha|ta,flag|7|
🇹🇨|flag: Turks & Caicos Islands|tc,flag|7|
🇹🇩|flag: Chad|td,flag|7|
🇹🇫|flag: French Southern Territories|tf,flag|7|
🇹🇬|flag: Togo|tg,flag|7|
🇹🇭|flag: Thailand|th,flag|7|
🇹🇯|flag: Tajikistan|tj,flag|7|
🇹🇰|flag: Tokelau|tk,flag|7|
🇹🇱|flag: Timor-Leste|tl,flag|7|
🇹🇲|flag: Turkmenistan|tm,flag|7|
🇹🇳|flag: Tunisia|tn,flag|7|
🇹🇴|flag: Tonga|to,flag|7|
🇹🇷|flag: Turkey|tr,flag|7|
🇹🇹|flag: Trinidad & Tobago|tt,flag|7|
🇹🇻|flag: Tuvalu|tv,flag|7|
🇹🇼|flag: Taiwan|tw,flag|7|
🇹🇿|flag: Tanzania|tz,flag|7|
🇺🇦|flag: Ukraine|ua,flag|7|
🇺🇬|flag: Uganda|ug,flag|7|
🇺🇲|flag: U.S. Outlying Islands|um,flag|7|
🇺🇳|flag: United Nations|un,flag|7|
🇺🇸|flag: United States|us,flag|7|
🇺🇾|flag: Uruguay|uy,flag|7|
🇺🇿|flag: Uzbekistan|uz,flag|7|
🇻🇦|flag: Vatican City|va,flag|7|
🇻🇨|flag: St. Vincent & Grenadines|vc,flag|7|
🇻🇪|flag: Venezuela|ve,flag|7|
🇻🇬|flag: British Virgin Islands|vg,flag|7|
🇻🇮|flag: U.S. Virgin Islands|vi,flag|7|
🇻🇳|flag: Vietnam|vn,flag|7|
🇻🇺|flag: Vanuatu|vu,flag|7|
🇼🇫|flag: Wallis & Futuna|wf,flag|7|
🇼🇸|flag: Samoa|ws,flag|7|
🇽🇰|flag: Kosovo|xk,flag|7|
🇾🇪|flag: Yemen|ye,flag|7|
🇾🇹|flag: Mayotte|yt,flag|7|
🇿🇦|flag: South Africa|za,flag|7|
🇿🇲|flag: Zambia|zm,flag|7|
🇿🇼|flag: Zimbabwe|zw,flag|7|
🏴󠁧󠁢󠁥󠁮󠁧󠁿|flag: England|flag,gbeng|7|
🏴󠁧󠁢󠁳󠁣󠁴󠁿|flag: Scotland|flag,gbsct|7|
🏴󠁧󠁢󠁷󠁬󠁳󠁿|flag: Wales|flag,gbwls|7|`;

let cache: EmojiRecord[] | null = null;

export function getEmoji(): EmojiRecord[] {
  if (cache) return cache;
  cache = RAW.split("\n").map((line) => {
    const [emoji, name, keywords, group, skins] = line.split("|");
    return {
      emoji,
      name,
      keywords: keywords ? keywords.split(",") : [],
      group: Number(group),
      skins: skins ? skins.split(",") : [],
    };
  });
  return cache;
}
