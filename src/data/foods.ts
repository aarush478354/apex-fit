import type { Food } from '../types';

// Name:serving:kcal:protein:carbs:fat. Approximate values; check labels for packaged food.
const RAW = 'Chicken breast:100 g:165:31:0:4|Chicken thigh:100 g:209:26:0:11|Ground beef 90/10:100 g:217:26:0:12|Sirloin steak:100 g:206:30:0:9|Salmon:100 g:208:20:0:13|Tuna (canned):100 g:116:26:0:1|Shrimp:100 g:99:24:0:0|Turkey slices:60 g:60:11:2:1|Egg:1 large:72:6:0:5|Egg whites:100 g:52:11:1:0|Tofu (firm):100 g:144:17:3:9|Black beans:1 cup:227:15:41:1|Lentils:1 cup:230:18:40:1|Greek yogurt (nonfat):170 g:100:17:6:1|Cottage cheese:1 cup:183:24:11:5|Milk (2%):1 cup:122:8:12:5|Cheddar:28 g:115:7:0:9|Whey protein:1 scoop:120:24:3:1|Protein bar:1 bar:210:20:22:7|White rice (cooked):1 cup:205:4:45:0|Brown rice (cooked):1 cup:216:5:45:2|Pasta (cooked):1 cup:221:8:43:1|Oats (dry):40 g:150:5:27:3|Quinoa (cooked):1 cup:222:8:39:4|Whole wheat bread:1 slice:81:4:14:1|Bagel:1:270:10:53:2|Tortilla:1 large:220:6:36:6|Potato:1 medium:161:4:37:0|Sweet potato:1 medium:112:2:26:0|Cereal:1 cup:150:3:33:2|Granola:50 g:235:6:32:10|Banana:1 medium:105:1:27:0|Apple:1 medium:95:0:25:0|Orange:1 medium:62:1:15:0|Blueberries:1 cup:84:1:21:0|Strawberries:1 cup:49:1:12:0|Broccoli:1 cup:31:3:6:0|Spinach:2 cups:14:2:2:0|Mixed salad:2 cups:20:1:4:0|Carrots:1 cup:52:1:12:0|Avocado:half:160:2:9:15|Almonds:28 g:164:6:6:14|Peanut butter:2 tbsp:188:8:6:16|Olive oil:1 tbsp:119:0:0:14|Hummus:2 tbsp:70:2:4:5|Pizza:1 slice:285:12:36:10|Burger:1:354:20:29:17|French fries:medium:365:4:48:17|Burrito bowl:1 bowl:650:40:65:25|Chocolate milk:1 cup:190:8:30:5|Sports drink:500 ml:130:0:34:0';

export const FOODS: Food[] = RAW.split('|').map((r) => {
  const [name, serving, kcal, p, c, f] = r.split(':');
  return { name, serving, kcal: +kcal, p: +p, c: +c, f: +f };
});
