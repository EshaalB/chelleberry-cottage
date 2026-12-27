# Gameplay and offline regression

Tested in the Windows Chromium in-app browser against production preview at 127.0.0.1:4381. The test used a disposable origin and generated sample saves. Both Node regression scripts and the final production build passed. The build still warns about the 1.70 MB shared JavaScript chunk.

| Workflow | Result |
|---|---|
| Kitchen | Made chamomile tea through all three steps, took the cup and verified the goal in the exported save. The boiling step exceeded the initial 10-second test window and later completed. Opened the fried eggs guide in the rebuilt game. Automated plating regressions passed for undercooked, cooked and burnt food. |
| Diary and focus | Wrote a page, saved it, added a task, started the timer and reopened both saved records with the server stopped. Export contained both. |
| Garden | Planted lettuce with the server stopped. The backup contained the plant and completion of the planting goal. Automated checks covered growth, watering, repeat watering, harvest and repeated rain for the same day. |
| Handheld | Selected and started Jar, Cairn, Ice, Lamps, Rings and Shelf, sent input and returned to the menu. All six ran for 1,200 simulated updates with finite scores. This check covers short play and state health rather than each win condition. |
| Rooms and objects | Ran and stopped the bath tap, wrote on the window, folded a worry and checked the cleared input, opened a pocket guide, turned on the television, invoked its next-view action, opened the wardrobe, picked up a shirt and exercised its wear action. Invoked the kitten call. |
| Photo and decoration | Downloaded a PNG and placed a small plant with the server stopped. The subsequent backup contained the plant at decoration version 11 and the television on state. |
| Ladders | Reached the lookout and clearing and verified both returns using the new actions under Gameplay → Something in this room. Both outbound actions were back in the deck menu afterward. |
| Settings | Reduced motion and volume adjustment responded. Muting disabled the main volume slider and unmuting restored it. The fullscreen switch stayed off in the embedded host. |
| Offline launch | Stopped the localhost preview process, verified that its TCP port rejected connections, reloaded the same URL, entered the cottage and used both eagerly and lazily loaded activities. Diary, focus, garden and decoration data were readable from the backup downloaded with the server still stopped. |

## Frame counter samples

Both quality presets were tested at 1280×720 on the same host. Each movement reading came from the built-in counter after a 1.15-second keyboard turn. The idle reading was 27 FPS on Low. The game deliberately caps idle drawing.

| Preset | Living room turns | Garden turns |
|---|---|---|
| Low | 50, 55, 55 FPS | 55, 55, 55 FPS |
| Medium | 55, 53, 55 FPS | 55, 55, 55 FPS |

## Fixes verified

- Plating undercooked food now shows failure feedback and avoids granting the hob goal. Properly cooked food still grants the goal and its success animation. The regression uses the actual plating result method with recorded game events.
- The lookout and clearing now expose return actions through the room menu. Browser round trips verified both directions.

## Coverage still open

Independent browser engines, physical touch devices, fullscreen in a standalone browser, pointer lock, device/context-loss recovery, background-tab behavior, audio listening and mixing, and an extended GPU or memory profile remain unverified. Gameplay coverage still needs full physical hob recipes, washer and laundry cycles, cleaning, exercise and knitting completion, all television views, pet feeding and fetching, uploaded-photo restore, and full win and score persistence checks for each handheld game. Save testing covered server loss, normal reload and the previously documented restore regressions. Device storage exhaustion and interrupted browser processes remain unverified.
