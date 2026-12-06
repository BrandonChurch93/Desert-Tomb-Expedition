# Round 34 details, King 1 (TEST ONLY: nothing installed, no rebake, no new surface sheet; rows stay stand-in)

Every number below is MEASURED by code unless marked otherwise. The stills and the test states were held in memory (`/dev/shm/k1r34`) and are not kept; their sha256 are here, and the tools that remake them are in `reports/king1/round34-logs/`.

## Sources (unchanged, read only)

| what | bytes | sha256 |
|---|---|---|
| R25, the installed king (git, this branch) | 2808912 | `314eb5e40f0553b2bed1f6b814ea43939e1e4934d8ab089eba4ceec15cc3c30a` |
| R25 colour map | 3819942 | `a0848a6836a1c4ff84784f1c5fb3f13f0a0fb9dcae6a0581a80ab87488647685` |
| R25 normal map | 2679484 | `f115a538230f7cadf7147ea3f7c95ee53fd5c937c23858f7eec80fcc9b29e8dc` |
| R25 occlusion, roughness, metal map | 3023303 | `4751237252aafaba9ddf6cbd71cf55e43bd0834e909d3b2596666d14c1d1025f` |
| R32 on the fist charts (gold) | 2982796 | `45168bb8e760689f53d44bf051cd78129bb12aeb6d0692f987c10a0724ff4c6e` |
| R32 plain (masks) | 2808916 | `7d6eef934dd48d3f506b66798e283b41b1fc26e2da9faadc1c1defe1ac1371b1` |
| F on the fist charts (gold) | 2982796 | `aaa580dc5215b656db0fefc34f050c692960be1698b5f8c23dd6c26fbef495a9` |
| F plain (masks) | 2808916 | `c54e99259d0052eda5e8f22b6f1e0ad82e2b2bd2d4b5692dd7fb271c8d530c81` |
| R32 maps (maps32/Td) albedo | 4257736 | `d537520c25ea55e2676d7c850689acc1020d8e36f8102a4c0d219443200869d5` |
| R32 maps (maps32/Td) normal | 3127677 | `941a65cf5ce4de3bfc16add53133e94206f8c04c13d69a61e7b6a6d89aaef70c` |
| R32 maps (maps32/Td) orm | 3432466 | `585862990a9d74b359c832f9999a553714a62329801b2896452718038b5eba9e` |
| F maps (maps32/Fd) albedo | 4257736 | `d537520c25ea55e2676d7c850689acc1020d8e36f8102a4c0d219443200869d5` |
| F maps (maps32/Fd) normal | 3127677 | `941a65cf5ce4de3bfc16add53133e94206f8c04c13d69a61e7b6a6d89aaef70c` |
| F maps (maps32/Fd) orm | 3432800 | `92035d28534a976d5c13e1cec51951bb7247f8abe1aaf0fc0b92efb79e7d4c12` |
| the approved king picture | 6188676 | `53c19947bab9c748e7256b33df21e7fcac06e8d8d3ed1342b4972a647ec24ca2` |
| kit/04-LOOK.md | 29620 | `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` |

## Test states (far fist only; flags as in `mk34.py`: L one baked-light texel, N one normal, M flat normal map, O occlusion 255, o occlusion even at 205 (letter E in names), A colour and roughness to the forearm's, c colour alone, r roughness alone)

| state | flags | glb sha256 | colour map | normal map | orm map | drawn |
|---|---|---|---|---|---|---|
| FA | A | `aaa580dc5215b656` | `e18f979d2a8bff63` | `cda9096cd06f56b1` | `81809c16671f749f` | yes |
| FC | c | `aaa580dc5215b656` | `e18f979d2a8bff63` | `cda9096cd06f56b1` | `07f6a26baf4201b0` | yes |
| FE | o | `aaa580dc5215b656` | `67550b5df88b7272` | `cda9096cd06f56b1` | `03e01f32cf38c0bf` | yes |
| FEA | oA | `aaa580dc5215b656` | `e18f979d2a8bff63` | `cda9096cd06f56b1` | `23a61fb17e43b811` | yes |
| FENM | oNM | `232d7ef5211b3666` | `67550b5df88b7272` | `90f3bc071760f697` | `03e01f32cf38c0bf` | no (made, not drawn) |
| FL | L | `5bd116e82374aec6` | `67550b5df88b7272` | `cda9096cd06f56b1` | `07f6a26baf4201b0` | yes |
| FLA | LA | `5bd116e82374aec6` | `e18f979d2a8bff63` | `cda9096cd06f56b1` | `81809c16671f749f` | no (made, not drawn) |
| FLENM | LoNM | `5217b1b05903a12a` | `67550b5df88b7272` | `90f3bc071760f697` | `03e01f32cf38c0bf` | yes |
| FLENMA | LoNMA | `5217b1b05903a12a` | `e18f979d2a8bff63` | `90f3bc071760f697` | `23a61fb17e43b811` | yes |
| FLNM | LNM | `5217b1b05903a12a` | `67550b5df88b7272` | `90f3bc071760f697` | `07f6a26baf4201b0` | no (made, not drawn) |
| FLO | LO | `5bd116e82374aec6` | `67550b5df88b7272` | `cda9096cd06f56b1` | `a792d61f569b1ac3` | no (made, not drawn) |
| FLONM | LONM | `5217b1b05903a12a` | `67550b5df88b7272` | `90f3bc071760f697` | `a792d61f569b1ac3` | no (made, not drawn) |
| FLONMA | LONMA | `5217b1b05903a12a` | `e18f979d2a8bff63` | `90f3bc071760f697` | `c5a22de80e74746c` | no (made, not drawn) |
| FM | M | `aaa580dc5215b656` | `67550b5df88b7272` | `90f3bc071760f697` | `07f6a26baf4201b0` | yes |
| FN | N | `232d7ef5211b3666` | `67550b5df88b7272` | `cda9096cd06f56b1` | `07f6a26baf4201b0` | yes |
| FNM | NM | `232d7ef5211b3666` | `67550b5df88b7272` | `90f3bc071760f697` | `07f6a26baf4201b0` | yes |
| FO | O | `aaa580dc5215b656` | `67550b5df88b7272` | `cda9096cd06f56b1` | `a792d61f569b1ac3` | yes |
| FONM | ONM | `232d7ef5211b3666` | `67550b5df88b7272` | `90f3bc071760f697` | `a792d61f569b1ac3` | no (made, not drawn) |
| FR | r | `aaa580dc5215b656` | `67550b5df88b7272` | `cda9096cd06f56b1` | `81809c16671f749f` | no (made, not drawn) |
| Fctl | - | `aaa580dc5215b656` | `67550b5df88b7272` | `cda9096cd06f56b1` | `07f6a26baf4201b0` | yes |
| TA | A | `45168bb8e760689f` | `e18f979d2a8bff63` | `cda9096cd06f56b1` | `b7d1c91604db6dc9` | yes |
| TE | o | `45168bb8e760689f` | `67550b5df88b7272` | `cda9096cd06f56b1` | `03e01f32cf38c0bf` | yes |
| TEA | oA | `45168bb8e760689f` | `e18f979d2a8bff63` | `cda9096cd06f56b1` | `23a61fb17e43b811` | yes |
| TL | L | `2059d2411135e1bc` | `67550b5df88b7272` | `cda9096cd06f56b1` | `3941179b24a87b87` | yes |
| TLA | LA | `2059d2411135e1bc` | `e18f979d2a8bff63` | `cda9096cd06f56b1` | `b7d1c91604db6dc9` | no (made, not drawn) |
| TLENM | LoNM | `bf0684acaba13700` | `67550b5df88b7272` | `90f3bc071760f697` | `03e01f32cf38c0bf` | yes |
| TLENMA | LoNMA | `bf0684acaba13700` | `e18f979d2a8bff63` | `90f3bc071760f697` | `23a61fb17e43b811` | yes |
| TLO | LO | `2059d2411135e1bc` | `67550b5df88b7272` | `cda9096cd06f56b1` | `a792d61f569b1ac3` | no (made, not drawn) |
| TLONM | LONM | `bf0684acaba13700` | `67550b5df88b7272` | `90f3bc071760f697` | `a792d61f569b1ac3` | no (made, not drawn) |
| TLONMA | LONMA | `bf0684acaba13700` | `e18f979d2a8bff63` | `90f3bc071760f697` | `c5a22de80e74746c` | no (made, not drawn) |
| TNM | NM | `f1f2051267b82023` | `67550b5df88b7272` | `90f3bc071760f697` | `3941179b24a87b87` | yes |
| TO | O | `45168bb8e760689f` | `67550b5df88b7272` | `cda9096cd06f56b1` | `a792d61f569b1ac3` | no (made, not drawn) |

Reference for L, N, A (`r34_ref.json`): {"what": "round 34 reference for tests L and N, from F (shape33/F3M2), far forearm ring (skin within 0.24 m of the far fist centre, over 0.2 m from the near), points facing the passing eye p2", "ring_points": 124, "ring_points_facing_p2": 78, "baked_light_ring_facing_q10_50_90": [0.662, 0.731, 0.928], "uv1": [0.2707071006298065, 0.5736476182937622], "uv1_point": 10479, "baked_light_at_uv1": 0.738, "normal": [0.9899728036386706, -0.13821427982946935, 0.029166091733576073], "far_fist_baked_q10_50_90": [0.43, 1.158, 1.945], "near_fist_baked_q10_50_90": [0.669, 0.919, 2.063], "albedo_gain": 1.2762, "roughness_shift": -0.055, "albedo_gain_and_roughness_shift_from": "cause34.py on round 33 F p2 seen pixels: albedo linear Y median far forearm 0.365 / far fist 0.286; roughness map median far forearm 0.278 - far fist 0.333"}

## Stills (film tier, 1360x765, 16 samples, the unforced eye; passing p1 p2, standing t1 t2; in memory only)

| still | bytes | file sha256 | pixels sha256 | seconds |
|---|---|---|---|---|
| k1_r34_FA_p2.png | 1534485 | `4bcdd73b2d4adcfc4f3b24b677d1968b3231bfc7b27fd86f5780c2e9ed519aa1` | `44ce4d4bb16e8fc2010eb3251363c7f99d4c0469c174630b41fca98abc3ea28b` | 42.9 |
| k1_r34_FA_t1.png | 1795144 | `255eb0e2c23163bfbf663b34ecdc3c985137882abaedd6a27f178d47776178d1` | `df2187a4eead3d61ddbf7b8bc35856e34a82fd1b4ad63186de89041fa1305ca5` | 32.3 |
| k1_r34_FC_p2.png | 1534513 | `6c279659e9c888ecc9fd426dc008c46c38f7931ddca9f597bb33e81c15cbd4fc` | `e793ef9f234285b3ea62173dd73caca731ef95fe23d4f9b03637da90489b937f` | 43.2 |
| k1_r34_FC_t1.png | 1795138 | `1512fe9fe24e14a7ea920817f66ca68fd31be69b5f1a6674e039be1d2b89691d` | `a3b8f6b481aa9617b28e9db977abe3551de743c266e72318efcaa5b4d834ce10` | 31.8 |
| k1_r34_FEA_p2.png | 1534360 | `0ad9be89b3d98fc91bd8ad5193420a115d61a063d53c9887e0df74f99b089172` | `7941b426fc25c95a33fea88726ca6ea36c7ce32ed1dac138be19867eb1d0f6c0` | 42.5 |
| k1_r34_FEA_t1.png | 1795057 | `5b67a20576417ce667f3264e95b3b70ce5675fcefd9cc54fe9a717fce4ffc974` | `cb63d6b198290e1b99f032142f1fed3293f94abb3eed4e189fbbdd542233d473` | 30.9 |
| k1_r34_FE_p2.png | 1534236 | `c009083d01fa818c14c84aa05a2a49a55a832a0227331eab04c147ad3ca5564f` | `533982362ed8bf7a783b0841f648ae19a76b5f0b90c4c5d6321054ec3c35e340` | 42.9 |
| k1_r34_FE_t1.png | 1794983 | `7771f2c90a8b112940ddd70e0ca3b7fb7c182836a408a014682b3260fc02edd4` | `4ed156b24085fb811924b7c89e4ebbe0c342d8c96625ca757cf7cce0e539bd57` | 31.1 |
| k1_r34_FLENMA_p2.png | 1534165 | `ceeabca719cd035fb0a31ae07e261ca748b750a11e1d3105784b238fa0982827` | `ba1be36a9e47a764b913973590ccb8b06abdaa298e999f0708fa63dfe78e6659` | 42.7 |
| k1_r34_FLENMA_t1.png | 1794692 | `21c8f546732b08a4d73944212a91ce98e88a080f489f837dfb69b525896defb8` | `16d4e0b5d9717455e3f36ee775b850ec68b405ef324fb55d641ea9e7a70422d3` | 31.4 |
| k1_r34_FLENM_p2.png | 1534106 | `b36ba23ad7c7fd5f79f9ca31f8040a8140d586f2b56aa321b25d716ccb15d782` | `daca6aa8d792c12181a3ede280daba2c951f511d80236823c96bff6dc42085bd` | 43.5 |
| k1_r34_FLENM_t1.png | 1794645 | `0d523c6d34740c8fee2e7ee935a90643cc151bc76554af81266759949431b8bb` | `60c7564540cb4ae106b489d5a1b0e888ac6211e6c2daf4223562978705336e42` | 31.7 |
| k1_r34_FL_p1.png | 1156992 | `fbb7b1f398e54fdbe456f2d07cc255a353f56dea3938eba0bd9d4c49918b3c62` | `cf689e285c15b13e242164d9f90d09cf2b4f58927a1fe5d53e351bd9e6cd28a1` | 53.7 |
| k1_r34_FL_p2.png | 1534256 | `22e9085f209b460fddbd806e99be3f8c7b1f215c14eabb6616a9249448f95265` | `29130ccf44ca599c1bb6f9545446fa0f5c000e6fcb78b511fc8aec5803e2a597` | 53.2 |
| k1_r34_FL_t1.png | 1795017 | `e845224e05460a0f7e1ce4fc0ad35c6d8ef17df2f14fef2863e622ffa0f81afd` | `5a44deaba5f0e55a7e1d0629cbbc7bf7b58cc7f1ba7bbc71d2be8e611c721abd` | 37.4 |
| k1_r34_FL_t2.png | 1751503 | `a91c4fada70090ab20bbff006b40f39949f05bfdcfc07d32822448efddb33f90` | `692d539f480d9104cb606af87543d2abba7204dc67cec1f268ffa0b3c9c1e73d` | 31.8 |
| k1_r34_FM_p2.png | 1534336 | `bf47dd6fe55a67b564903aca727d7459f25e2c5d68c6e975a3f6ef06decce4da` | `57806efd61c53416362ba4d6cf25ad1d15474f897fa52396d870d1c65d12268f` | 43.3 |
| k1_r34_FM_t1.png | 1795055 | `5cb018d73f7c6986175d2189396cab01f4b28e8dcb0e2423f0af57816b823977` | `c1f8f1a140e590c9b62bc357ad924715f7e51d11b38afefaac5fc0c14c09e60b` | 31.9 |
| k1_r34_FNM_p2.png | 1534491 | `b52061c3c9a2d57dbd6d30d16a721fc0b99a3746291aa7eedf33fcb26c3cff17` | `ab2b4baacdae23e0879c3d37f99d7c8f38102e0de6497e36e082d2be24f3902c` | 43.0 |
| k1_r34_FNM_t1.png | 1795020 | `6151ab123aae2dfab623abd30ff56684621332def2092d9ae543a1ee9a22951b` | `dd5926e61690bceeeb942d98809e2eff87fc7c31903a9b17b4f8af3bcd0a3317` | 31.1 |
| k1_r34_FN_p2.png | 1534508 | `41b636d0fd60b8f70de7d71cda108397b2da7535c2f54862be159bd647edcb18` | `42053ff1c8a56649fe6f4892e0eaf48130105a942820369d50907a791543c040` | 42.9 |
| k1_r34_FN_t1.png | 1795006 | `5c782dea0019d2876678f26e27dba1a8b4a959d0ed2227a23375f3b811bb409a` | `ba6836fca984253248e0bb13b9583ed658685efb4be606048583b33a0f0a6ba4` | 31.1 |
| k1_r34_FO_p2.png | 1534331 | `39cb06a67e1633cd4aba84c4be49d1054cc17db2e3a3e6f66b4b80b8cb55aded` | `5877757685a71a94cd52cbf62dfc43f009a066f7014dbfe2d822ecd8681912c4` | 43.4 |
| k1_r34_FO_t1.png | 1795018 | `4afd96e6444812b30ae92d7a41f43f6438ea8c108107be200f650a20d8231bed` | `4aec6b2171c1602292b894c8a791dae3bab43b8c3b71fcb6922241160615bac2` | 31.8 |
| k1_r34_Fctl_p2.png | 1534348 | `acafbbfc401d78741137bf52f3e24a568c3b6de7e610b937c03dbc58722f1862` | `2e324a130bd2500a8cc06a66366d2024f880f1ae78cea94cf0928915bbce3c09` | 42.6 |
| k1_r34_Fctl_t1.png | 1795045 | `c2184adbdd7aee7415e6fcd913d34f4ce5e32ea647a8c32ec5af8162f83b687f` | `b9c942d41731916c63b9ade0c1e626c339350a998020542befe65ef97ff537c1` | 31.9 |
| k1_r34_TA_p2.png | 1534354 | `0e809eaa75453a74b28c06efd1b1b15ea6d7184e86889c281c70d702e8885689` | `0457e35d558a99a3acc59690bab5b92249af4b5c3984587d5599325a353d824f` | 72.1 |
| k1_r34_TA_t1.png | 1795078 | `84981c3576875e81ad7dbca3508a64665b8ada71acfa1885c7cf1126097abe27` | `d77bce36697ba2e86536e34ba904fd496ab975ae1ee569f7df33088eb153289a` | 42.8 |
| k1_r34_TEA_p2.png | 1534256 | `d566d5f1f48cf994ff00ba5018a123c0509cae4c61ba3e20a22c461d0d7c14ed` | `f3c0eae98b14d967645f8a1a530d7b73fb4d535b4c5f2b47fe4f462d9380f238` | 43.4 |
| k1_r34_TEA_t1.png | 1794935 | `ea4445c1ad077c7107a0dc5283dd61b77c3b8f7a0bf73f6e8f087aba86b9b70c` | `fbc9d7b3bd926dfb23c291471b77bbc2de6a5a9ca4edcce700d94983fee45934` | 31.6 |
| k1_r34_TE_p2.png | 1534159 | `e7cf3b2546aa294b6fbc2ac34e831203e225ee7b7852762654d98a1c7680d843` | `68550543c02f375693b63552a8866448fee1c28219fd65f4eb08f8d5374e4d3a` | 43.2 |
| k1_r34_TE_t1.png | 1794867 | `6af23df2f5ff2ceffcdcf7521bcca0570002fdeb3f0e89f255551f72b25a8e30` | `d85c8ff7087b2398e285dcc6e80685e026a5899aa273b5bf179cdc4cb8dc60e1` | 31.3 |
| k1_r34_TLENMA_p2.png | 1534086 | `50100afbfa07d78731e0a1b7e1ab67e5d86365da899ded7025e2c8b9c5387147` | `b93e85da0b7ba13ad35e505f7f4c28893e614bd70c1e15cf38c264501deb7764` | 42.7 |
| k1_r34_TLENMA_t1.png | 1794728 | `e9a3099b368fd1741fc62b2afb2179b5147d1378663de0dd5060c3ebc1b09a9b` | `eb4d0630bfab18fc422f6c3848409afbb20068f5f268b94ac3d45f57f940aac7` | 31.8 |
| k1_r34_TLENM_p2.png | 1534024 | `6f67a6c43b8cd0d9f4a8a9b7c1cd22a1054929b4e2d86edaae16d27d92d01a67` | `40fef0b6d400031f1125c35dd5d310cab284344d77f094562efb66a32be8793a` | 43.0 |
| k1_r34_TLENM_t1.png | 1794644 | `e2c6e2b95501ab3912ac58d09e98f7431bbf8b144be60efde0ac654c98f092f6` | `5517d8dc45fcf47a2721df8aecbd51e8d3cdf2f1a07f62c4c9b3aee2c388bc12` | 31.1 |
| k1_r34_TL_p1.png | 1156962 | `1daade7707e6bb83b02755ea657c1d445e37ac12a4edbca0a792c672d10fe982` | `f57744df198a58833b11c3ba45e185515676f2007b39fb315cf2a4a80f45464e` | 57.4 |
| k1_r34_TL_p2.png | 1534141 | `209713aa58ffac69eb199f3a0957da2ed9e05e7efcb9eabbaf1769776cc2bb3b` | `42f617aa91313547eb076c4cc16095b4f7b7869a9b7573d0acc2a596b5821e2c` | 54.9 |
| k1_r34_TL_t1.png | 1794946 | `12f65d7e8ec2f06a5729d15c1018813d8fc99116e8b8969f06a24eda915f7b9c` | `5a79184864f6dc117566f4150cf7997019b61c8adf4bcc98f54a811402d4caa8` | 44.2 |
| k1_r34_TL_t2.png | 1751329 | `eccf1c7e49af6996ee483d603cebf6729964104f2679893c9308395b052689cb` | `23fa77ffd2e95044adf931ad677e0e6f73666ae7a40915d3b286058576d80bc9` | 31.8 |
| k1_r34_TNM_p2.png | 1534301 | `498804e591dda76439086261c04075b117ecbc78b1b081f9e263d2ed6e8f118c` | `cb34edc675903825d205e7aafc864e0dea5dc29d16791b9f1517a33344b0bb08` | 43.3 |
| k1_r34_TNM_t1.png | 1794961 | `609dd14a897c4ef136251b775e514a02a960e6cff02b3dadca55664924ff05a0` | `4a177db277a6ae900ce4bea28d177e4a31c6a15d0b273abb74bc9b062ff7399a` | 31.6 |

## Far fist against its forearm and the near fist (L* medians over the seen pixels of each region; `meas34.py`, `r34_fist.json`)

In state names T is R32; R25, T, F, Fplain and Flit are measured on round 33's stills; the rest are this round's test states.

```
state     p1                      p2                      t1                      t2                       (far fist L50 / fist - forearm / near fist L50)
R25        38.4 / -22.6 /  47.2    43.7 / -20.7 /  50.9    52.9 / -10.9 /  54.0    59.2 /  +0.2 /  55.6 
T          34.0 / -26.7 /  60.3    38.2 / -26.1 /  64.1    47.1 / -16.5 /  63.6    57.3 /  -1.2 /  67.0 
F          34.6 / -26.1 /  60.3    40.2 / -24.1 /  64.1    49.9 / -13.7 /  63.6    59.7 /  +1.0 /  67.0 
Fplain    -                        46.1 / -18.2 /  68.2    55.6 /  -8.0 /  67.9   -                     
Flit      -                        52.0 / -12.3 /  64.1    55.0 /  -8.6 /  63.6   -                     
TL         36.5 / -24.2 /  60.3    41.0 / -23.3 /  64.1    44.5 / -19.1 /  63.6    49.1 /  -9.4 /  67.0 
FL         36.5 / -24.2 /  60.3    41.4 / -22.9 /  64.1    45.7 / -17.9 /  63.6    49.9 /  -8.8 /  67.0 
FNM       -                        55.7 /  -8.6 /  64.1    54.2 /  -9.4 /  63.6   -                     
FO        -                        53.3 / -11.0 /  64.1    62.1 /  -1.5 /  63.6   -                     
FA        -                        50.7 / -13.6 /  64.1    60.7 /  -2.9 /  63.6   -                     
FE        -                        45.8 / -18.5 /  64.1    55.3 /  -8.3 /  63.6   -                     
Fctl      -                        40.2 / -24.1 /  64.1    49.9 / -13.7 /  63.6   -                     
TE        -                        44.7 / -19.6 /  64.1    52.1 / -11.5 /  63.6   -                     
FLENMA    -                        67.9 /  +3.6 /  64.1    64.4 /  +0.8 /  63.6   -                     
FC        -                        50.4 / -13.9 /  64.1    59.9 /  -3.7 /  63.6   -                     
TLENMA    -                        67.6 /  +3.3 /  64.1    64.9 /  +1.3 /  63.6   -                     
FLENM     -                        58.5 /  -5.8 /  64.1    54.7 /  -8.9 /  63.6   -                     
TNM       -                        55.1 /  -9.2 /  64.1    54.5 /  -9.1 /  63.6   -                     
TA        -                        48.3 / -16.0 /  64.1    57.5 /  -6.1 /  63.6   -                     
FN        -                        56.0 /  -8.3 /  64.1    54.2 /  -9.4 /  63.6   -                     
FM        -                        40.2 / -24.1 /  64.1    49.7 / -13.9 /  63.6   -                     
TLENM     -                        58.5 /  -5.8 /  64.1    55.4 /  -8.2 /  63.6   -                     
FEA       -                        57.1 /  -7.2 /  64.1    66.2 /  +2.6 /  63.6   -                     
TEA       -                        54.7 /  -9.6 /  64.1    62.3 /  -1.3 /  63.6   -
```

## Disk and render budget (`budget_r34.log`, `disk_r34.log`)

```
11:00:13 TL started: free 605 MB, need 4 MB (trial adds 1328801 bytes, twice), left at the worst 601 MB (reserve 600 MB)
11:03:57 TL started: free 987 MB, need 9 MB (trial adds 1328801 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 978 MB (reserve 600 MB)
11:09:22 TL ended: free 987 MB
11:09:22 FL started: free 987 MB, need 9 MB (trial adds 1329194 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 978 MB (reserve 600 MB)
11:15:06 FL ended: free 987 MB
11:15:06 FNM started: free 987 MB, need 9 MB (trial adds 1274125 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 978 MB (reserve 600 MB)
11:18:34 FNM ended: free 987 MB
11:18:34 FO started: free 987 MB, need 9 MB (trial adds 1316171 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 978 MB (reserve 600 MB)
11:21:40 FO ended: free 987 MB
11:21:40 FA started: free 987 MB, need 9 MB (trial adds 1340382 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 978 MB (reserve 600 MB)
11:24:41 FA ended: free 987 MB
11:24:41 FE started: free 987 MB, need 9 MB (trial adds 1312272 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 978 MB (reserve 600 MB)
11:27:30 FE ended: free 987 MB
11:27:30 Fctl started: free 987 MB, need 9 MB (trial adds 1329194 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 978 MB (reserve 600 MB)
11:30:14 Fctl ended: free 987 MB
11:30:14 TE started: free 987 MB, need 9 MB (trial adds 1312272 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 978 MB (reserve 600 MB)
11:32:55 TE ended: free 987 MB
11:32:55 FLENMA started: free 987 MB, need 9 MB (trial adds 1268161 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 978 MB (reserve 600 MB)
11:35:33 FLENMA ended: free 987 MB
11:35:33 FC started: free 987 MB, need 9 MB (trial adds 1337795 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 978 MB (reserve 600 MB)
11:38:12 FC ended: free 987 MB
11:38:12 TLENMA started: free 987 MB, need 9 MB (trial adds 1268161 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 978 MB (reserve 600 MB)
11:40:49 TLENMA ended: free 987 MB
11:40:49 FLENM started: free 987 MB, need 9 MB (trial adds 1257203 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 978 MB (reserve 600 MB)
11:43:25 FLENM ended: free 978 MB
11:43:25 TNM started: free 978 MB, need 9 MB (trial adds 1273732 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 969 MB (reserve 600 MB)
11:46:01 TNM ended: free 972 MB
11:46:01 TA started: free 972 MB, need 9 MB (trial adds 1340019 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 963 MB (reserve 600 MB)
11:49:17 TA ended: free 972 MB
11:49:17 FN started: free 972 MB, need 9 MB (trial adds 1329194 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 963 MB (reserve 600 MB)
11:51:53 FN ended: free 972 MB
11:51:53 FM started: free 972 MB, need 9 MB (trial adds 1274125 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 963 MB (reserve 600 MB)
11:54:26 FM ended: free 972 MB
11:54:26 TLENM started: free 972 MB, need 9 MB (trial adds 1257203 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 963 MB (reserve 600 MB)
11:57:00 TLENM ended: free 972 MB
11:57:00 FEA started: free 972 MB, need 9 MB (trial adds 1323230 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 963 MB (reserve 600 MB)
11:59:33 FEA ended: free 972 MB
11:59:33 TEA started: free 972 MB, need 9 MB (trial adds 1323230 bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst 963 MB (reserve 600 MB)
12:02:06 TEA ended: free 972 MB

start 11:03:57 free 987 MB
11:03:57 lowest 987 MB
11:03:58 lowest 986 MB
11:04:56 lowest 985 MB
11:05:03 lowest 984 MB
11:06:25 lowest 980 MB
11:19:12 lowest 974 MB
11:41:09 lowest 966 MB
11:45:21 lowest 965 MB
11:46:21 lowest 959 MB
11:49:38 lowest 958 MB
end 12:02:07 free 972 MB lowest 958 MB
```

## My slips (`r34_slips.txt`)

```
10:58 MT, MY SLIP (round 34): at 10:53 I ran git fetch/merge/branch WITHOUT turning git's automatic housekeeping off. Git began packing loose objects in the background
(.git/objects/pack/tmp_pack_KK7Xa1, 633958400 bytes, last written 10:56) and the disk fell from 605 MB free to 1 MB free (read 10:57:36); one file write of mine failed ("storage is full").
No git process was running when I looked; no gc.pid, no gc.log. I removed that one temp pack (git's own unfinished temp, nothing refers to it) at 10:58: free 605 MB again.
Read back after: loose objects 7390 (equal to before), packs 32, garbage 0; HEAD, agent/king1-round33, agent/king1-proofs, origin/main resolve to the hashes they had.
Set for this checkout only: git config gc.auto 0, maintenance.auto false (so it cannot recur). No render was running; nothing of mine was lost but the failed write (made again).
11:02:39 MT, SECOND SLIP (round 34): first render job (TL). I had counted 4 MB for it (the trial's files standing in public/ and dist/); the drawing itself took more disk for a moment
(the browser's own temporary files): free fell to 597 MB, 3 MB under my 600 MB reserve. The watcher (floor 600) stopped the job at once; public/assets restored from git; no still was written.
Remedy (11:04): dist/ (383 MB, the build's output, remade by every job and by `npm run build`) is kept in memory (/dev/shm) for the length of the tests, through a link named dist;
the disk then holds about 985 MB free while a job runs. At the round's end the link is removed and dist/ is built on disk again.
12:03 MT, CLOSE: dist/ is NOT built on disk again (against the 11:04 line above): a build on disk dips under the 600 MB reserve, and this round's proofs and commits took about 18 MB of git objects. Gates run with dist/ in memory; then the link and the memory copy are removed. npm run build remakes it.
12:07 MT: gates exit 0 (12:02:26-12:06:31, dist/ in memory); the link dist and the memory copy removed; no dist/ on disk now; free 969 MB.
```

## Gates on the committed tree (installed king R25; `gate_r34_summary.log`)

```
tree e305e565ab0756cef884d3b1f73bc20327a94e04 start 12:02:26
git status public src pipeline before: 0 changed files
build (dist from the committed tree, installed king) exit 0
typecheck exit 0
dist-check exit 0
still-fresh exit 0
git status public src pipeline after: 0 changed files; free disk 969 MB
end 12:06:31
dist link removed 12:06:39: no dist/ on disk; free disk 969 MB
```

## Proof pictures (whole stills side by side, unmarked; `proofs34_raw.txt`)

```
commit 7f7a4212d27d5ffbe277eae4cb77b0f607c0c9fa (remote 7f7a4212d27d5ffbe277eae4cb77b0f607c0c9fa)
proofs/king1/round34/k1_r34_p2_R32_F_above_identical_light_below.png c74f32be0ca0104ed338fd4179b5dff5fb63117f584d9fb7e7e57e07bd91fea6 in place c74f32be0ca0104ed338fd4179b5dff5fb63117f584d9fb7e7e57e07bd91fea6 2747807 bytes
proofs/king1/round34/k1_r34_t1_R32_F_above_identical_light_below.png c1f2fadf2eb3655be057de0f687e1966a1b0bbc747293954d7c66cd7e0c4ee9d in place c1f2fadf2eb3655be057de0f687e1966a1b0bbc747293954d7c66cd7e0c4ee9d 3158594 bytes
proofs/king1/round34/k1_r34_p2_t1_R25_R32_R32_even_occlusion.png d8da6aa8deecf02c3b4948e0490e611163c9fbe9d453c18d26c6247eb2d422eb in place d8da6aa8deecf02c3b4948e0490e611163c9fbe9d453c18d26c6247eb2d422eb 3043348 bytes
round ref agent/king1-proofs-round34 = 7f7a4212d27d5ffbe277eae4cb77b0f607c0c9fa at 11:42:19; round 33's ref f61cd8536dc0ce354bfa6709585a342a8e81f810
commit b3bf4ef684938d8b55d2470367bb71bc59bbec3a (remote b3bf4ef684938d8b55d2470367bb71bc59bbec3a)
proofs/king1/round34/k1_r34_p2_F_light_normals_occlusion_above_colour_three_four_R25_below.png 67139c45d6a7f949e202de8c81d20e98cf365ef87521194b05a58f6fae72e553 in place 67139c45d6a7f949e202de8c81d20e98cf365ef87521194b05a58f6fae72e553 2956718 bytes
proofs/king1/round34/k1_r34_t1_F_light_normals_occlusion_above_colour_three_four_R25_below.png f933009c50f182d64299839da56ec64fe9a7f01ffc748ff0785c883d7d5d2c61 in place f933009c50f182d64299839da56ec64fe9a7f01ffc748ff0785c883d7d5d2c61 3324581 bytes
round ref agent/king1-proofs-round34 = b3bf4ef684938d8b55d2470367bb71bc59bbec3a at 11:44:01; round 33's ref f61cd8536dc0ce354bfa6709585a342a8e81f810
commit 62224ba4a4a974de9bb7aa322606d2fd2e67066e (remote 62224ba4a4a974de9bb7aa322606d2fd2e67066e)
proofs/king1/round34/k1_r34_p2_t1_R32_R32_even_occlusion_and_colour_F_F_even_occlusion_and_colour.png 4741309ce265654edf44e413f550d290e4356769c6a7e091469a21c9680aa179 in place 4741309ce265654edf44e413f550d290e4356769c6a7e091469a21c9680aa179 3111713 bytes
round ref agent/king1-proofs-round34 = 62224ba4a4a974de9bb7aa322606d2fd2e67066e at 12:02:44; round 33's ref f61cd8536dc0ce354bfa6709585a342a8e81f810
```

## Files in `reports/king1/round34-logs/`

| file | bytes | sha256 |
|---|---|---|
| budget_r34.log | 4265 | `b10623a88661dc37bbf6674cdcd74e6f666f7d561ac23619eb99b0d906ab6034` |
| cams34.mjs | 2677 | `e5644c2392a460e89a2310c75b8717be11f82d5909db99c74a6d30b29da8de26` |
| cause34.log | 19124 | `21aad697f8418a882907ed2f3c595e09e428c365d325722cbb277095e54df1dd` |
| cause34.py | 10912 | `2c4ce38db57a573cd5272ae46019baa2dfa4d041bb1b38b828fc8fad88e47a0c` |
| comp30.py | 766 | `d9eeb56e7756c1537fbefe07c95583af65a3cac94edc6acace2fcc1c86446263` |
| crop33.py | 1483 | `1262da66bdd1cdfb7aad624d794e3249f55bfdd5d183f590bf10046177338a1d` |
| details34.py | 4957 | `ab8e48c05a94980e81923fdb5462f68af2335b15173bf930dc9fa086a64602a9` |
| dfwatch.sh | 869 | `3b2e5d97e7ee4ecd60425fef0ab97d0b0a090200a6956af96a9e401bd56b170f` |
| disk_r34.log | 296 | `8cbb8d94cd614cad5495ffe2efed160a6a458b255a565bc2abbc1104c91c6ae4` |
| gate_r34_build.log | 1025 | `3eee5a5f92ff9067de4561468f624404385e76af14e91ea58e147b1b0653bfab` |
| gate_r34_distcheck.log | 2060 | `8bb9e49d0a165b09b557cda7ed994c35e2242a8ace765eed7d5c58a729e80895` |
| gate_r34_fresh.log | 973 | `a4cb93427acc22f8a8d16efbc1c72a740ac3b8f11d40fd8522506e4238894a4e` |
| gate_r34_summary.log | 378 | `74029f17c0e0d1bb7664e53400da0ef466cfdb1566fafa6930194268caad3bbd` |
| gate_r34_typecheck.log | 58 | `8d5d6a6a629c727c4d6e90e8e461648638f8d05c623fdc3bd68d4ddbe6093846` |
| gates34.sh | 1379 | `620d4843ef9bae5ffbe3acad34a9e30594dcad6429be65320a98512b808da1bc` |
| gitpush34.sh | 2105 | `7ffbb3c08a327871e966c6411292047e6f4d2670285c34d8ffac488e2643aaa7` |
| logs34.sh | 1505 | `0c8462e46adc27528fe5847100dd17d52895415f1cf8bdf46b9c68d9ec2f08a1` |
| meas34.py | 1902 | `f784583a268cfbab78cb97a002070393a853420c81e1ca9a9f083bcc44b1875c` |
| mk34.py | 7023 | `7baf8eaacf51cef40e2b1d2cf865761bb9ccb37512c3b83422ee321c2190cceb` |
| mk34all.log | 345 | `ec80bb3176a6d27ceb3b17c48f1476de6bb363ee57c4db8814980c833fa72214` |
| mk34all.sh | 750 | `54beea1b5285aade92f507637600cdef245d0121d6a16c4da2db05cadd8df64d` |
| mk34b.log | 146 | `35980c27e05042252569b7507e8fad7c2061678c3ffd625d05c1fafa561d0cff` |
| mk34b.sh | 745 | `61886198f0fa2c77b51370a25ee2238a13660f750fa8cf31e117a65cbb35449b` |
| mk34c.log | 265 | `f5d8be7afae1ca12193e8a755ebd0d53142dfced13ff5ccc87b6a095a5cd415d` |
| mk34c.sh | 792 | `e6e58089c562c7d1f271c6d04679787657c6ede33add2679ac4f74fb3356b8ce` |
| norm34.py | 2811 | `6b904943d30c86585ecea9555ac822f0a3ff6a090189afcb10f3471b24483bf8` |
| proofs34_raw.txt | 2154 | `b4ab6c6973e97c1c4c7d1f39d7a7cf8bfd3d62e1d759f40cc38d1628d66e3a4b` |
| push34.sh | 865 | `5fa59c1a10bb756d0f2b996a75cc069b15bc67d3b4d1beb01de577e4376ddcd4` |
| r34_cause.json | 23674 | `dcce5391b6ba3e802da17ac4e510c553c1bbdb83de8b64abbb690fed8ce73a34` |
| r34_fist.json | 90846 | `9c7240550646b7ee4c8d1596fc03a2e07344dd5f164969aba0f088b8f5a359fd` |
| r34_norm.json | 3808 | `c2306369b2307387400a68888d585206b45cc02de5bc82e2cdc1310311adb7fd` |
| r34_queue.txt | 207 | `f17328d66d3a605be4386e688c0f177c24bde8be0a837546d4f89fdc9efeba39` |
| r34_ref.json | 885 | `940e6e72c8b565ee08fcdd807b60f17c71871e3f69071317cc972de1f6e83123` |
| r34_shadow.json | 41370 | `5b6277d5e5cdb88c84fb85b420f06ef428adfd6dcbdd8a614a42112f04067abc` |
| r34_sheet.json | 3143 | `bea6a07b6fba2e70d9891ede6beb8e66201f65556179b207228761d0e7a51807` |
| r34_slips.txt | 2001 | `f4fafc2e496ad0cbf594b28525a47064625b7292f20cc54e77b1eba1233449ba` |
| r34_staged.log | 1989 | `bc57c7da547b9885890ba8929c33158e679a8981fad8e6c0fec186af5ce6ee31` |
| r34chain.sh | 3239 | `c01985024d108f995115227ef3e51926df5d1f74c2dea653d62d5cb03470f6b1` |
| ref_in_memory.json | 885 | `940e6e72c8b565ee08fcdd807b60f17c71871e3f69071317cc972de1f6e83123` |
| seen33.py | 6545 | `fcd0541c25e7784e8c6c7ae787160ab29c874d8a4104dc36e5804a90a7048a30` |
| shadow34.log | 20000 | `244c4dbc6557b2caca27bc49781d4b511d160f5b994888bcf690afb9bb18df4e` |
| shadow34.py | 5670 | `7984c51ccb42a419abcee374663d613c142cfd686b0fec14cd744157c8a44b44` |
| sheet34.py | 2912 | `abf17e78c49b68d5ba0d98d29b6cb9026ba4c5233e312b6b7faece37faa4e050` |
| state_FA.json | 2293 | `31079e9adc6dd5ea47e5d1f2b30f5a3a20b8995c1e5d3d676da2682bc7935def` |
| state_FA_files.sha256 | 465 | `aa7e5c77cf63c1761a619db423fef49d61d5ef92acc763a16560881163a0e49d` |
| state_FC.json | 2289 | `3fc209d681a08512d4af27f145e619705e1e51b76c33e14ad2d196eae05a8e10` |
| state_FC_files.sha256 | 465 | `0710f49ce9af842333fbf71c7561e2b85e541f517405285bf96d54774f3f8902` |
| state_FE.json | 2290 | `7d5e24d28a6ca4db88ae41e0aaab81011df568ce53476c2fbd1c9086b489f4fd` |
| state_FEA.json | 2296 | `b0982dcc4b8dfe7a68324156c460de5b1eb13566ffd80afe43d1c8bc7b6c494e` |
| state_FEA_files.sha256 | 465 | `3b3e14a28429ea8d686aa43709234edacbdaf985cf37f972aab1b42959de8e0c` |
| state_FENM.json | 2311 | `6c7e4e27e391b540d8b33eda1c1d6019127e9bbe9457666fcc71de7feb551e8e` |
| state_FE_files.sha256 | 465 | `edc07859af00a51dad8614acb40971797a5ba8e9ada5f22334e254adbb148b6d` |
| state_FL.json | 2302 | `06387c4d7d6e61ec4ca6b72a2c9a1de361f1f44bec0d2bb3ac566a5e86012eea` |
| state_FLA.json | 2312 | `46712ef3e401fef8d614a5223940a19e864d870f65a533fa028f572c192265d5` |
| state_FLENM.json | 2329 | `9d4285f627b2035bc63b3828874b41f3b126a2d398859be084d07f1bbc386480` |
| state_FLENMA.json | 2335 | `db620324176c00c97a8a7cb5219d4e01dca5da81eab8d80cfa1ba019fed8b9aa` |
| state_FLENMA_files.sha256 | 465 | `6d79687222fbe11c1a9b81263b4a84f302f74a50f26b98ec2ccab60d1df9f76d` |
| state_FLENM_files.sha256 | 465 | `fd6ccdb090bf6f93a1f8b6ecac706da7b7a86c01c9985fb0fe3df7f406812913` |
| state_FLNM.json | 2322 | `167e27ea7743e688570fce7501d0b78ccc3a789476b5f4b925ee4f58ca7b6514` |
| state_FLO.json | 2309 | `2b741b9660eeada515b75d91b942835129c8f527c2ce10549cb25479fd8719f2` |
| state_FLONM.json | 2329 | `af2f70398f9dfaaf27e2e2529023148eff9074dc04f69a47299770179381709e` |
| state_FLONMA.json | 2335 | `42c17daf653e8ae11682296f83d9b39be5daf4ace82a5aebdfca7cb749cbcd0a` |
| state_FL_files.sha256 | 465 | `c393367cb1a8ff0dce9128ca2dfaac9e9937b47cf8f0b4927483ce1f83635da2` |
| state_FM.json | 2289 | `d0a7cdb1ed515e7e9737041ae0e75f3e827a5004fd63509e03120ced4c973475` |
| state_FM_files.sha256 | 465 | `92776832d6b339270b89b77408b7ba9f3c3fdbadbe826f09997885fd997ffe7f` |
| state_FN.json | 2298 | `75aab26b8965b6d36d83655f0590da0c59fffade31331e447becbd9a483992fd` |
| state_FNM.json | 2304 | `fd4ec4440d5a7959f531795360f7478fcfe0d5608a558305c2929a0c8bddf785` |
| state_FNM_files.sha256 | 465 | `bacaa756da201cd8dce4b94f6c305cdd63d0e37a569144acb4a20b3dcdb71611` |
| state_FN_files.sha256 | 465 | `f1526f9c0a3a396c1a3640bff19f9cee0712c1178af921bf3f2098704fb7f819` |
| state_FO.json | 2290 | `87f2ee3f283343185e15c9e20323688c0368dc1ba1786ab9e042a8804c041206` |
| state_FONM.json | 2311 | `e2faded7e4e22703094a2a8756610699aaaa97e2b823f92d0d8c9d416aba8d42` |
| state_FO_files.sha256 | 465 | `a9a9c1b34ebbc2986eccdb2739e3fa20759b88c2cb4c2bfb70ced8ed8e09a87a` |
| state_FR.json | 2289 | `9135a64095d5a9fa8f360a0588ba1c69e2c2b931b0b82a473ef2b8ecd5dbdddf` |
| state_Fctl.json | 2286 | `f584450eeb01fb64287c5085edd2b1fd76237b1222e03c43d10d14af1919edd2` |
| state_Fctl_files.sha256 | 465 | `c1db15990318f73c489ad5811d38e85cf2001437074f78d1bbf79111a813157c` |
| state_TA.json | 2295 | `205757d2ce3d779321069b9f651b4d9f540d27f5a2c9643cc530ed0625a0d948` |
| state_TA_files.sha256 | 465 | `81bb220d250dee9979ff5a89da3685913d339d71f41beee7c120d71ddc4941a2` |
| state_TE.json | 2292 | `bdaccce408e05cd3af4a627a56bf6c5492cbd7cfedb595f4ad175897fa9f47dd` |
| state_TEA.json | 2298 | `d0a834f31a34e1838e0c6c7a484fb75aec8589b8c5f6520ed4b6f3d70eaf675e` |
| state_TEA_files.sha256 | 465 | `f9f1dc13bc6a3f3989ec8edef0fbc6854997b1979d3065e22c40c62bcd3e9546` |
| state_TE_files.sha256 | 465 | `9c0148d002428b0262ec4dafec9d9039d1a494d44734cf76f84b00bd2d640e7a` |
| state_TL.json | 2304 | `da80995bf8497d8705c11af094f0c38a9fd81d16bb264b0f72f1f678aafacb40` |
| state_TLA.json | 2314 | `0adffa9093809c55fefa4aa966ac58b3ea30d2c6b394ebcae07c1324afad1ab2` |
| state_TLENM.json | 2331 | `433781733a0eff3a54d1378017d75548e622b2ee4fd6bd859911480afa361dde` |
| state_TLENMA.json | 2337 | `cdab5784d2cfce2a22f960e8dd4e2f9429be8b856b6a735a362807d2a521f756` |
| state_TLENMA_files.sha256 | 465 | `501b145fd4282d0ab23788d8ab2a8cc734284ff5c9ed56b8fe80739d1cf0b10d` |
| state_TLENM_files.sha256 | 465 | `d838a1a9abef48a7046c6d23ac75b8a3b37b93247aa7423b0229e15aa0439875` |
| state_TLO.json | 2311 | `84888e6a0f7a5e5aceec4064a50a524034865f9dd5519ec9d9aa2959ba2e4b05` |
| state_TLONM.json | 2331 | `9ad055b76dd554e067df002cb81707911603d8fb12fc1eecab7fb14c13a09641` |
| state_TLONMA.json | 2337 | `5aaecfe3741c441d3cc4b84bb67f9db9ffaca1c00090091ad7b7da81ca798168` |
| state_TL_files.sha256 | 465 | `5b726bd7a47ef9db5a452d9f9f30d280b691a43e20e1be01fb462a70e59a5331` |
| state_TNM.json | 2306 | `807a2f4759e5e1baa5d74841e46ffb65d7f741f9be396691bc42b5b5b6c332eb` |
| state_TNM_files.sha256 | 465 | `36c5e9bdf80e9c2d597611708ae89152861482a9395d902b80213c4b6aa1aac9` |
| state_TO.json | 2292 | `ef31975b4c0def3ce4b24715860e2b9b70b1ecf3ffe93bca39c9cdc59ab262b1` |
| still_k1_r34_FA_p2.json | 759 | `578a12ac220db3927da165ca0f299ab1817b581329a52c4cea5833618c30ce56` |
| still_k1_r34_FA_t1.json | 766 | `e91a3a40596ed990e94ee3a247329377a59277a32a60fcce7d181d1e30036814` |
| still_k1_r34_FC_p2.json | 759 | `6e4de1c7dd0907f730cd5e10b814eaf87b80e15f45aedf24a1f54e857d9708cf` |
| still_k1_r34_FC_t1.json | 767 | `76c71d98e24ca50192bf7a6e7e64c9e60c1ad472ee42017654ea462167826e26` |
| still_k1_r34_FEA_p2.json | 761 | `16a3cea4ac1375afd8546ad7660ec87db33fcf95f39bea1d3c3f782a243f4bd9` |
| still_k1_r34_FEA_t1.json | 769 | `d879301c2721442b2aff96e0e98dd46c11165bf9e311fc7ff86664cdaf195198` |
| still_k1_r34_FE_p2.json | 759 | `08e4e84a09b32e6a75dd07423b6ff4f2aa009d5ac0996d0b0556598a113c0518` |
| still_k1_r34_FE_t1.json | 768 | `3e03a84fbb60b533a115218d17d5c8da131001cabe60b1e7046a7614a515c226` |
| still_k1_r34_FLENMA_p2.json | 763 | `7d156a88200d279cf4fd95a70d72048a0aca211790535da088092e205b5f8bc1` |
| still_k1_r34_FLENMA_t1.json | 771 | `949a6db66b0ed7da7d0f7cdd2cf0e315d940ec3b32c8ef01318f60704bee792b` |
| still_k1_r34_FLENM_p2.json | 762 | `88f39d62f551786796c4de4bd319109015bc9f82c27c51be647a5992aae21287` |
| still_k1_r34_FLENM_t1.json | 772 | `f0fc56a69679d234e839c71920305d75eb736847faf012bb99ccd62f382f2105` |
| still_k1_r34_FL_p1.json | 759 | `ee4c48cce8df2c0f608e198b937df879162f5e40f3f7848d220669086a6a1256` |
| still_k1_r34_FL_p2.json | 759 | `33cc4ac1c7991ae75e94e0361e6b3b92b3c2c7ea51712d8903716ec55178c616` |
| still_k1_r34_FL_t1.json | 767 | `859499d24f5d5d5f20d27c4554dfb1bea9288ccf317002d9effadb6811ba2584` |
| still_k1_r34_FL_t2.json | 767 | `decab90bd1c855cd3474cfd5ca0d4172dd70cef1660bd961970eb337544e020e` |
| still_k1_r34_FM_p2.json | 760 | `f6fbdbaa6e838e4b77469ebd6fa43471300f2a016874a6cfb6425d253ee46542` |
| still_k1_r34_FM_t1.json | 768 | `02436ada1080436b62fb66c6c3b4a1fabdc49e024bc5a2f2642b5eb7d211246a` |
| still_k1_r34_FNM_p2.json | 761 | `b54f28d838f8047335da1bf672b5daa9d2eb2fd9f4a0a64d5f5130efd8c3c0b5` |
| still_k1_r34_FNM_t1.json | 770 | `6c23b240cfad3b6fbf2140d1f01c61e627955bfa1023b1808a56677d9b1238c8` |
| still_k1_r34_FN_p2.json | 761 | `2f1c24e422b3158f6a56f86d1a3bf3b207c1c1d3f65fdcc995223f3b36e7e94f` |
| still_k1_r34_FN_t1.json | 769 | `5e6ea45f109f7195d820ecbe48e14e846cbf13c24c7270580bcc49a0d9430217` |
| still_k1_r34_FO_p2.json | 761 | `65706d7839d367a23c1d60edf5e17face547aac1370e8ecda47a0da87555fd97` |
| still_k1_r34_FO_t1.json | 769 | `485d16e9be399e9a91abf79024763a7782e6fe8e8a0d8e6ac92cb91cbef0525a` |
| still_k1_r34_Fctl_p2.json | 760 | `dfb2a37563a2b8423142dda0b5952ff95f7880b037893ceb7084586bf5f9edeb` |
| still_k1_r34_Fctl_t1.json | 769 | `b5ae5b950f29274b4641cdee0cd01394f9e3ee215c7bcfd93afd0078e023abff` |
| still_k1_r34_TA_p2.json | 759 | `27a8ec549e12babcdf916e54eebe655dc6414b83fcaedee51451c82ce139b447` |
| still_k1_r34_TA_t1.json | 767 | `31902f142083df5914b399a565965d184064aa6b0d8e7b3f130d380061e8bff7` |
| still_k1_r34_TEA_p2.json | 761 | `12fbb564dff2e30b14f5d5459fb9b2ef45102d41d77e100d1df6b77dddeec105` |
| still_k1_r34_TEA_t1.json | 769 | `565f47f1ff1e794485258d685d0b92d80116971a29f63afd08ce90628aeb1fd1` |
| still_k1_r34_TE_p2.json | 760 | `feb1c2825c0286cf25b313b4a37a8cc77d28a73581b59abbe14e38c4e34d2328` |
| still_k1_r34_TE_t1.json | 769 | `38e34f36d1d25e7fde23c41eaa3eb79da55d229fa355963b3f9bea50a9b7309c` |
| still_k1_r34_TLENMA_p2.json | 765 | `6dbfe69e26d245211c40c3ab697fd2db9fdc71d2a02ba0b2ee42b3eec7f720e7` |
| still_k1_r34_TLENMA_t1.json | 773 | `810aeb7432f449900887b2aece69a6bd73fb1f4783229bf78009a33bd3734f61` |
| still_k1_r34_TLENM_p2.json | 761 | `bfa002b049db761a91498dd83463174be22cf0c1bdfb19ebf0fe625b59b82256` |
| still_k1_r34_TLENM_t1.json | 770 | `23a4638afe0e33ad964e2fefe89ac2bd544f78769e49476b63e4ca71dbcc45c2` |
| still_k1_r34_TL_p1.json | 758 | `64940c1194be3d39bc625e2fed6170440a1f4cf8c879efa28020541f7549b5e2` |
| still_k1_r34_TL_p2.json | 759 | `da5cb62a1727d14694d77b9653b94fc504c2abab70f06dcec897274f11926482` |
| still_k1_r34_TL_t1.json | 766 | `3cbc704a2dea0229de7f2b66a9c18644ca001d6536e3cb159c8b4eea7e4ee392` |
| still_k1_r34_TL_t2.json | 766 | `0d6b06ae63456314c4f3be6ccfd4f4649b4a64451185be7ee0c0fab0bb8c9c52` |
| still_k1_r34_TNM_p2.json | 761 | `eaf3d0a0be10d1550328f4403c65c4ab48325c5d4d6f012681ca9e3dda9ab74d` |
| still_k1_r34_TNM_t1.json | 769 | `3e454a8432ae02aeced845eaf74fc628ee7ccc02dd4e239246e41b601c280010` |
| stills_png.sha256 | 3526 | `c5e52ea0c71cb8a1bb15e2d22846ff0362767f22d0aeae62018a45f4d67d4bd5` |
| tab34.py | 896 | `4587fbf75bfc0d72b5eee4c790fe3477b6987a54a72d305d8714128b2d2e127c` |
| working-notes.md | 3331 | `e852fc19bdd980c7a39a78eadcea62075e1423c75ce4cb292a393cea247e798c` |

`reports/king1/round34-notes.md` sha256 `1cedda6d426ec4a2520c16d05a55d7f988f917f21b3a8de3b45e4545aa8009f7`
