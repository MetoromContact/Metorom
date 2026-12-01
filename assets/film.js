/* Ground Sound I — scroll-driven film for the product page.
   The render is a frame sequence (assets/film/f0001.webp …) drawn to a canvas.
   Scrolling sets the film position; the picture glides to it, and when scrolling stops
   the page settles on the nearest part so each explanation can be read in full.
   Regenerate the frames from a new render with tools/film-frames.sh. */
(() => {
  const root = document.getElementById("metorom-film");
  if (!root) return;

  const FRAMES = 588; // 15 fps; the last black frames of the render are left out
  const FPS = 15;
  const SRC = (i) => `/assets/film/f${String(i + 1).padStart(4, "0")}.webp`;

  // [start s, end s, scroll weight (screens), side, dark text?, copy]
  const PARTS = [
    { t: [0, 9.6], w: 2.1, side: "l", kind: "intro",
      en: { title: "Earthed sound.", body: "A three-way monitor made for listening from the floor, with your whole body." },
      ja: { title: "腰を下せば、\n心は静まる。", body: "畳や絨毯など、床の上で最高の音を味わうための3ウェイモニタースピーカー。" } },
    { t: [9.6, 12.4], w: 1, side: "r",
      en: { title: "Three parts,\none system.", body: "Horn, midrange pair, and bass cabinet each keep a form of their own." },
      ja: { title: "3つのパート、\nひとつのシステム。", body: "ホーン、2基の中域、低域キャビネット。それぞれが自分のかたちを持っています。" } },
    { t: [12.4, 14.9], w: 1, side: "r",
      en: { title: "Midrange pair", body: "Voices and most instruments live here. Each driver sits in its own enclosure, apart from the cabinet." },
      ja: { title: "中域ドライバー", body: "声や多くの楽器が響く帯域。各ドライバーは、キャビネットから離れた専用のエンクロージャーに収まります。" } },
    { t: [14.9, 17.0], w: 0.9, side: "r",
      en: { title: "Separate mounts", body: "Each enclosure rests on its own mount, so the parts stay apart and the system stays modular." },
      ja: { title: "独立した取り付け", body: "各エンクロージャーは専用の取り付け部に載り、パーツ同士を離したまま、モジュラー構造を保ちます。" } },
    { t: [17.0, 20.7], w: 1.1, side: "r",
      en: { title: "The horn", body: "A compression driver and biradial horn carry the highs into the room. The horn is made from aged Japanese maple." },
      ja: { title: "ホーン", body: "コンプレッションドライバーとバイラジアル・ホーンが、高域を部屋へと導きます。ホーンは日本の熟成メープル材から。" } },
    { t: [20.7, 22.9], w: 0.9, side: "r",
      en: { title: "Horn arm", body: "A single arm holds the horn between the midrange pair." },
      ja: { title: "ホーンのアーム", body: "1本のアームが、2基の中域のあいだにホーンを支えます。" } },
    { t: [22.9, 25.4], w: 1, side: "r",
      en: { title: "Tuned to your room", body: "Built-in amplification and 96 kHz DSP. Crossover, EQ, and delay adjust to the room and to how you listen." },
      ja: { title: "部屋に合わせて整える", body: "アンプと96 kHz DSPを内蔵。クロスオーバー、イコライザー、ディレイを、部屋や聴き方に合わせて調整できます。" } },
    { t: [25.4, 28.7], w: 1, side: "r",
      en: { title: "Wooden feet", body: "Two wooden feet lift the cabinet just off the floor, where the listening happens." },
      ja: { title: "木の脚", body: "2本の木の脚が、キャビネットを床からわずかに持ち上げます。" } },
    { t: [28.7, 31.9], w: 1, side: "r",
      en: { title: "Bass cabinet", body: "The LAB 12 handles the lows from its own sealed cabinet beneath the horn and midrange." },
      ja: { title: "低域キャビネット", body: "LAB 12が、ホーンと中域の下にある専用の密閉型キャビネットから低域を担います。" } },
    { t: [31.9, 33.3], w: 0.9, kind: "scene", en: { title: "On the floor" }, ja: { title: "床に座って" } },
    { t: [33.3, 35.6], w: 0.9, kind: "scene", en: { title: "In the living room" }, ja: { title: "リビングで" } },
    { t: [35.6, 37.9], w: 0.9, kind: "scene", en: { title: "Under the open sky" }, ja: { title: "空の下で" } },
    { t: [37.9, FRAMES / FPS], w: 0.9, kind: "scene", en: { title: "Into the night" }, ja: { title: "夜の中へ" } },
  ];
  // Where the highlighted part is in each frame: centre x, y, then left, right, top, bottom (0–999 of the frame)
  const TRACK=[497,506,300,693,222,777,497,506,300,693,222,777,497,506,300,693,222,777,497,506,300,693,222,777,497,506,300,693,222,777,497,506,300,693,222,777,497,506,300,693,222,777,497,506,300,693,222,777,497,506,300,693,222,777,497,506,300,693,222,777,497,506,300,693,222,777,497,506,300,694,222,777,498,506,300,694,222,777,498,506,300,695,222,777,499,506,300,696,222,777,499,506,301,697,222,777,500,506,302,697,222,777,500,506,302,698,222,778,501,506,303,699,222,779,501,506,304,699,222,781,501,506,305,699,222,782,502,506,305,699,222,783,502,506,306,699,222,784,502,505,305,699,222,786,501,505,305,699,222,787,501,505,304,699,222,788,500,505,303,699,222,788,499,504,302,698,222,788,498,504,302,697,222,788,496,504,302,694,222,788,495,504,302,692,222,788,494,503,302,689,222,788,492,504,305,684,222,791,491,505,307,679,222,793,489,505,310,674,222,796,488,507,316,666,222,800,487,509,321,658,222,805,487,511,327,649,222,810,487,514,336,643,221,816,488,516,346,637,220,823,488,518,356,631,218,829,492,520,364,628,217,832,496,521,371,625,216,836,500,523,379,622,215,840,504,522,382,628,213,839,509,521,386,633,212,837,513,520,389,639,211,836,516,518,384,647,211,831,520,516,379,656,211,826,523,514,375,664,211,821,523,511,367,671,211,815,523,508,359,678,211,809,522,505,352,685,211,803,520,504,343,688,210,799,518,502,335,690,208,796,516,500,327,693,207,792,514,499,321,693,206,791,512,499,316,693,205,789,510,498,310,693,203,788,509,498,307,693,202,788,507,497,305,693,201,788,505,497,302,693,200,788,502,496,301,691,200,788,500,496,300,689,200,788,497,496,300,687,200,788,493,495,300,681,201,789,490,495,300,676,202,791,486,495,300,670,203,792,482,497,303,661,203,796,479,499,307,652,203,799,476,501,310,643,204,804,475,504,318,635,205,809,474,507,325,628,206,814,473,510,333,620,207,819,476,513,341,616,207,823,479,515,348,612,207,826,482,518,356,608,207,830,486,519,359,611,210,830,489,520,363,615,212,830,493,520,366,618,215,829,496,519,363,626,216,826,500,518,359,633,217,824,503,517,356,641,218,820,503,515,350,650,220,815,503,514,343,659,221,810,504,512,337,668,222,805,503,510,330,674,222,802,502,509,323,679,222,798,501,507,316,685,222,794,500,507,311,687,222,792,499,506,307,689,222,789,498,506,302,691,222,788,496,506,300,691,222,788,495,506,298,691,222,788,494,506,296,691,222,788,493,506,295,690,222,788,492,506,294,690,222,788,491,506,293,689,222,788,491,506,293,688,222,788,491,507,293,688,222,788,491,507,293,687,222,788,491,507,294,688,222,787,492,507,295,688,222,786,492,507,295,689,222,784,493,507,296,690,222,783,493,507,296,690,222,782,494,507,297,691,222,781,494,507,298,692,222,779,495,507,299,692,222,778,495,507,299,693,222,777,495,507,299,693,222,777,496,507,300,693,222,777,496,507,300,693,222,777,496,507,300,693,222,777,496,506,300,693,222,777,496,506,300,693,222,777,496,506,300,693,222,777,496,506,300,693,222,777,496,506,300,693,222,777,496,506,300,693,222,777,496,506,300,693,222,777,496,506,300,693,222,777,496,506,299,693,222,777,496,506,298,693,222,777,495,506,298,693,222,777,494,505,297,692,222,777,493,505,296,690,222,777,492,504,296,689,222,777,490,503,294,686,222,776,488,502,291,683,222,775,485,501,289,681,222,773,481,499,286,675,221,771,476,496,282,669,220,768,472,494,279,664,218,766,465,491,273,656,216,761,458,488,266,649,213,756,452,485,260,641,211,751,442,481,252,631,208,746,433,477,244,621,206,741,424,474,235,611,203,736,413,470,226,600,201,731,403,467,217,589,199,726,393,463,208,578,196,722,383,461,199,568,195,718,373,459,190,558,194,714,363,456,181,548,192,710,356,455,174,540,192,708,349,454,167,532,192,705,341,453,160,524,192,703,337,455,155,519,195,702,332,458,150,515,197,701,328,460,146,511,200,699,325,467,143,508,216,699,322,473,140,506,232,699,320,480,137,503,248,699,318,487,136,501,263,699,317,493,135,500,278,699,315,500,133,498,292,699,315,504,133,497,306,699,314,509,132,496,319,699,313,513,131,494,333,699,313,513,132,494,334,699,313,514,133,493,335,699,313,514,133,493,337,699,314,515,135,494,338,699,314,516,136,495,339,699,315,517,137,495,340,699,317,519,141,496,344,701,318,522,144,497,348,702,320,524,148,497,352,703,323,528,153,497,358,704,326,532,159,497,364,705,329,536,164,497,370,707,331,542,169,496,379,709,333,548,174,495,387,712,336,554,179,493,396,715,337,562,182,492,406,719,338,569,185,490,416,722,339,576,187,489,426,726,337,586,183,488,434,737,334,596,179,488,443,748,332,606,175,487,451,759,325,620,163,486,460,780,318,634,151,484,469,801,311,648,139,483,477,821,302,660,123,480,482,846,292,672,108,477,487,871,283,683,92,475,492,895,276,689,80,468,485,913,269,694,68,462,477,930,262,699,56,456,469,947,266,675,69,450,453,918,269,652,83,445,437,888,273,628,96,439,421,858,280,604,113,435,405,820,286,580,130,431,389,782,293,555,148,427,372,744,299,532,165,426,366,705,306,510,182,425,360,667,312,487,200,425,355,629,312,486,200,425,355,627,313,486,201,425,355,624,313,485,202,425,355,622,316,485,205,426,355,623,318,486,207,427,355,624,320,487,210,429,355,625,327,488,219,434,356,626,334,489,228,438,358,627,340,491,237,443,359,628,355,492,257,454,361,628,370,493,276,464,364,628,385,494,296,475,366,628,409,494,326,492,369,624,433,493,357,509,371,619,456,492,387,527,374,614,484,486,418,550,371,603,513,479,448,574,369,592,541,473,479,597,366,581,560,457,498,620,354,564,580,441,518,642,342,546,599,425,537,664,329,529,607,393,537,678,301,501,615,361,537,692,273,472,623,330,537,706,244,444,601,296,509,690,206,422,579,263,481,675,168,400,557,230,454,660,130,377,535,206,426,635,100,384,513,182,398,610,70,390,490,159,370,585,41,396,468,192,356,558,78,417,446,225,342,531,115,438,424,258,329,504,152,459,423,297,337,494,202,480,422,336,345,483,253,501,421,375,354,473,303,522,420,415,362,468,354,522,419,454,371,464,405,522,418,493,380,459,455,522,418,493,382,457,455,522,419,493,384,455,455,522,420,493,387,453,455,522,423,494,391,456,457,523,427,496,395,459,458,524,431,497,399,462,460,525,440,501,410,471,466,528,449,505,421,479,472,530,458,509,431,487,478,533,467,512,441,494,485,535,475,516,451,502,491,538,484,520,461,509,497,540,489,522,467,514,501,541,495,525,474,519,506,543,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,500,527,481,524,511,544,478,526,452,506,502,549,456,525,422,488,492,555,434,523,393,470,482,560,409,520,361,451,471,566,383,516,328,433,460,572,358,513,296,414,449,577,333,509,263,395,438,582,308,505,230,376,427,587,282,501,198,357,416,592,279,499,194,355,413,591,276,496,191,354,412,591,273,494,187,353,411,590,273,493,187,353,411,589,273,492,187,353,411,589,273,492,187,353,411,588,275,491,189,355,409,587,276,489,191,356,408,586,277,488,194,358,407,585,281,485,199,362,405,581,284,482,205,366,402,577,288,478,210,370,400,573,295,473,221,377,396,566,303,467,232,384,392,559,310,462,244,391,388,551,321,454,258,400,384,539,332,447,272,409,379,526,343,439,286,418,375,513,353,432,296,427,370,502,363,425,307,435,365,491,373,418,317,444,360,480,378,411,321,449,352,473,384,404,324,454,343,465,390,397,328,459,335,458,388,389,318,459,321,458,386,380,308,460,307,459,383,372,298,461,294,459,374,362,283,458,279,461,364,353,267,456,264,464,355,344,252,454,249,466,345,337,238,448,239,471,336,330,224,441,229,476,326,323,210,435,218,481,316,327,207,419,229,482,306,332,205,403,240,483,295,336,202,386,252,485,289,343,205,368,265,479,282,350,209,350,279,472,276,357,212,332,292,465,270,363,216,318,306,455,263,370,219,305,319,445,257,376,223,291,333,435,255,376,223,288,333,428,253,375,224,286,333,421,251,375,225,285,333,413,253,374,227,286,333,412,255,373,229,287,333,411,257,373,231,289,333,411,264,371,239,294,333,407,270,369,246,300,333,403,277,367,254,305,333,400,288,365,266,315,333,395,300,363,278,324,333,390,311,361,289,333,333,385,320,359,299,342,333,380,330,357,309,351,333,375,339,354,319,360,333,370,344,353,323,365,333,369,348,353,327,370,333,368,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,353,352,331,375,333,366,349,369,327,372,342,393,345,387,322,369,350,421,342,404,318,366,359,448,338,422,313,364,368,475,334,439,308,361,376,502,330,456,303,358,385,529,326,474,298,356,393,556,322,491,293,354,402,583,318,508,288,351,411,610,318,508,288,352,411,610,318,508,288,353,411,610,318,508,287,354,411,610,318,507,287,354,411,610,318,507,287,355,411,610,318,507,287,356,411,610,319,506,288,356,411,610,320,505,289,357,411,610,321,504,289,358,411,610,325,502,293,361,409,608,329,501,298,365,408,606,333,499,302,368,407,603,345,497,315,379,406,599,357,494,329,389,405,596,369,492,342,400,403,592,381,490,355,409,402,588,392,489,368,419,401,585,404,487,381,429,400,581,412,486,390,436,400,580,420,485,400,443,400,578,429,485,409,450,400,577,429,485,409,450,400,577,429,485,409,450,400,577,429,485,409,450,400,577,429,485,409,450,400,577,429,485,409,450,400,577,429,485,409,450,400,577,429,485,409,450,400,577,429,485,409,450,400,577,429,485,409,450,400,577,429,485,409,450,400,577,429,485,409,450,400,577,429,485,409,450,400,577,419,490,376,456,406,580,409,496,343,462,412,582,398,501,309,468,418,585,386,507,274,475,424,587,373,513,240,481,430,590,359,518,205,487,437,592,346,524,170,493,443,594,333,530,136,500,449,597,320,536,101,506,455,599,316,536,100,506,455,599,313,536,99,506,455,599,310,537,98,506,455,599,310,538,99,506,455,601,310,539,100,506,455,602,311,540,101,506,455,603,315,543,106,506,457,606,319,547,111,506,458,608,323,550,117,506,461,610,332,559,134,511,474,615,342,567,151,515,488,620,351,576,169,520,502,625,373,585,194,533,515,629,395,594,221,545,529,633,417,603,248,558,542,636,439,611,277,575,554,644,461,620,306,592,566,651,482,629,335,610,577,658,499,632,351,622,577,663,515,635,367,635,577,668,532,638,384,647,579,673,532,642,391,652,580,681,532,645,395,657,580,689,531,649,399,661,580,698,525,651,394,660,580,703,518,653,389,660,580,708,512,655,383,659,580,713,505,641,375,658,544,721,499,627,367,658,508,728,493,613,359,657,471,735,491,597,350,659,434,740,489,580,342,661,397,744,489,564,335,664,361,748,490,546,330,667,324,751,492,528,325,671,287,755,494,511,321,674,250,758,495,509,318,678,249,760,497,508,316,681,247,761,499,506,314,685,246,762,499,505,314,685,245,763,499,504,313,686,245,765,498,503,312,687,244,766,498,503,312,687,243,766,498,503,312,687,242,766,498,503,312,687,240,766,498,502,311,688,238,767,498,502,309,688,236,768,498,502,308,689,233,770,498,500,305,692,227,773,498,499,301,694,221,777,497,498,298,697,215,781,497,495,290,704,201,788,497,493,282,711,187,796,496,490,275,718,174,803,496,488,259,734,158,819,496,486,243,750,142,835,496,483,227,766,126,851,496,484,200,793,109,868,496,484,173,820,91,886,496,484,146,847,74,903,496,486,123,870,65,916,496,488,100,893,57,930,496,489,77,916,48,944,496,491,64,929,43,947,496,492,51,942,38,951,496,494,37,955,33,955,496,494,37,955,33,955,496,494,37,955,33,955,496,494,37,955,33,955,496,494,37,955,33,955,496,494,37,955,33,955,496,494,37,955,33,955,496,469,36,957,31,916,496,445,35,958,28,878,497,420,33,959,26,840,497,395,32,961,23,802,499,371,31,962,21,763,501,346,29,964,18,725,505,323,28,965,16,694,510,299,28,966,14,664,518,280,28,968,12,649,526,285,29,968,14,672,534,294,31,968,15,703,541,303,32,968,16,734,549,316,33,968,17,768,555,329,35,968,19,803,554,354,36,966,21,841,551,377,37,965,23,872,546,400,37,964,26,903,538,420,37,962,27,918,530,439,37,961,28,932,523,455,37,959,30,940,515,470,37,958,31,947,507,482,37,957,32,951,499,494,37,955,33,955,498,494,37,955,33,955,490,491,37,955,33,955,484,487,36,954,33,955,477,474,35,953,32,950,471,460,33,953,31,945,464,442,31,952,30,935,458,425,29,951,28,925,451,403,27,951,27,903,445,381,25,951,26,881,442,357,23,952,23,845,445,336,22,953,21,809,451,314,21,955,18,770,456,303,21,956,17,735,462,291,21,957,16,701,467,284,22,959,15,671,473,276,22,961,14,641,479,272,23,962,12,624,485,269,24,964,11,607,489,268,24,964,11,603,495,268,26,966,11,605,499,268,26,967,11,610,507,272,28,968,12,631,514,277,29,970,13,652,522,285,31,971,15,683,529,294,33,972,16,714,537,307,35,972,17,750,544,320,37,972,18,785,549,342,40,971,21,825,551,364,41,970,23,859,548,388,42,968,26,893,542,409,42,966,27,911,535,430,42,964,28,930,528,447,41,962,30,939,521,464,40,959,31,947,514,477,40,958,32,951,507,489,39,957,33,955,502,492,38,956,33,955,493,494,37,954,33,955,490,494,36,953,33,955,478,482,34,951,32,951,466,470,32,950,31,947,454,454,30,948,28,940,442,437,28,947,26,932,430,416,26,946,23,911,418,395,24,946,21,890,410,370,22,947,18,855,406,345,20,950,16,819,406,319,19,953,14,779,414,305,19,957,12,744,426,291,19,960,11,707,437,282,19,964,11,673,448,272,19,967,11,640,459,267,19,970,11,620,473,263,19,973,11,601,481,262,19,973,11,596,494,261,19,974,11,592,502,261,20,974,11,592,516,265,22,974,11,606,527,268,24,974,11,620,539,277,28,974,11,652,550,286,31,974,11,685,561,300,35,974,12,724,570,315,38,974,14,763,576,340,42,973,15,804,579,365,44,971,16,844,574,391,46,969,18,883,563,413,46,967,21,909,553,436,46,965,23,935,543,453,44,963,26,944,532,470,43,961,28,952,522,482,42,959,30,953,511,493,40,957,31,955,504,494,39,956,32,955,496,494,37,955,33,955,494,495,37,955,33,955,491,495,37,955,33,955,488,496,36,955,33,955,484,496,35,955,33,955,481,496,35,955,33,955,478,497,34,956,33,955,475,497,33,957,33,955,473,498,33,957,33,955,473,498,32,958,33,955,473,498,31,959,33,955,476,498,31,959,33,955,478,498,31,960,33,955,481,498,31,961,33,955,484,498,31,962,33,955,486,498,31,962,33,955];
  // Quiet spot for the words in each part: the emptiest area of the picture over the time the
  // words are on screen (top-left corner, as a share of the frame). Found from the render itself.
  const PLACE = [[0.037, 0.433], [0.6, 0.333], [0.731, 0.456], [0.037, 0.289], [0.731, 0.456], [0.525, 0.6], [0.037, 0.2], [0.731, 0.578], [0.037, 0.511]];
  const TAIL = 0.5; // extra screens after the last part before the page moves on
  const TOTAL = PARTS.reduce((a, p) => a + p.w, 0);
  let acc = 0;
  for (const p of PARTS) { p.s0 = acc; acc += p.w; p.s1 = acc; }

  // ---------- DOM ----------
  root.className = "mf";
  root.style.height = `calc(${(TOTAL + TAIL) * 100}svh + 100svh)`;
  root.innerHTML = `<div class="mf__stage"><canvas class="mf__canvas" aria-hidden="true"></canvas>
    <div class="mf__copy"></div><div class="mf__fade"></div></div>`;
  const stage = root.querySelector(".mf__stage");
  const canvas = root.querySelector(".mf__canvas");
  const copyBox = root.querySelector(".mf__copy");
  const fade = root.querySelector(".mf__fade");
  const ctx = canvas.getContext("2d", { alpha: false });
  const els = PARTS.map((p, i) => {
    const d = document.createElement("div");
    d.className = `mf__part mf__part--${p.kind || "detail"} mf__part--${p.side || "l"}`;
    d.dataset.i = i;
    copyBox.appendChild(d);
    return d;
  });
  const lang = () => (document.documentElement.lang || "ja").toLowerCase().startsWith("ja") ? "ja" : "en";
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  function fillCopy() {
    const l = lang();
    PARTS.forEach((p, i) => {
      const c = p[l];
      const H = p.kind === "intro" ? "h2" : "h3";
      els[i].innerHTML = `<${H} class="mf__title">${esc(c.title)}</${H}>${c.body ? `<p class="mf__body">${esc(c.body)}</p>` : ""}`;
      els[i].dataset.w = "";
    });
  }
  fillCopy();
  new MutationObserver(fillCopy).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  // ---------- frames: coarse first, then fill in ----------
  const imgs = new Array(FRAMES).fill(null);
  const ready = new Uint8Array(FRAMES);
  const order = [];
  for (const step of [32, 16, 8, 4, 2, 1]) for (let i = 0; i < FRAMES; i += step) if (!order.includes(i)) order.push(i);
  let next = 0, inflight = 0;
  function pump() {
    while (inflight < 6 && next < order.length) {
      const i = order[next++];
      const im = new Image();
      im.decoding = "async";
      inflight++;
      im.onload = () => { imgs[i] = im; ready[i] = 1; inflight--; if (Math.abs(i - shown) < 40) { need = true; kick(); } pump(); };
      im.onerror = () => { inflight--; pump(); };
      im.src = SRC(i);
    }
  }
  pump();
  const nearest = (f) => {
    for (let d = 0; d < FRAMES; d++) {
      if (f - d >= 0 && ready[f - d]) return f - d;
      if (f + d < FRAMES && ready[f + d]) return f + d;
    }
    return -1;
  };

  // ---------- scroll → film time ----------
  const unit = () => stage.offsetHeight || window.innerHeight; // one screen
  const sectionTop = () => root.getBoundingClientRect().top + window.scrollY;
  const scrollPos = () => (window.scrollY - sectionTop()) / unit(); // in screens
  function timeAt(s) {
    if (s <= 0) return 0;
    for (const p of PARTS) if (s < p.s1) return p.t[0] + ((s - p.s0) / p.w) * (p.t[1] - p.t[0]);
    return PARTS[PARTS.length - 1].t[1];
  }

  // ---------- drawing ----------
  const probe = document.createElement("canvas");
  probe.width = 32; probe.height = 18;
  const pctx = probe.getContext("2d", { willReadFrequently: true });
  let box = null, W = 0, H = 0, DPR = 1, shown = -1, drawnFrame = -2, need = true, cur = 0, target = 0, last = 0;
  function resize() {
    const r = stage.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(r.width); H = Math.round(r.height);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    root.classList.toggle("is-portrait", W / H < 1.2);
    need = true;
  }
  const avg = (d, y0, y1) => {
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = y0; y < y1; y++) for (let x = 0; x < 32; x++) { const k = (y * 32 + x) * 4; r += d[k]; g += d[k + 1]; b += d[k + 2]; n++; }
    return [r / n, g / n, b / n].map(Math.round);
  };
  function draw(f) {
    const k = nearest(f);
    if (k < 0) return;
    if (k === drawnFrame && !need) return;
    drawnFrame = k; need = false;
    const im = imgs[k];
    pctx.drawImage(im, 0, 0, 32, 18);
    const px = pctx.getImageData(0, 0, 32, 18).data;
    const top = avg(px, 0, 2), bot = avg(px, 16, 18);
    const ar = im.naturalWidth / im.naturalHeight;
    let dw, dh;
    const cover = W / H > 1.2 && Math.abs(W / H - ar) / ar < 0.3;
    if (cover) { dw = Math.max(W, H * ar); dh = dw / ar; }
    else { dw = Math.min(W, H * ar * 1.0); dh = dw / ar; }
    const dx = (W - dw) / 2;
    const dy = cover ? (H - dh) / 2 : Math.max(0, H * 0.42 - dh / 2);
    box = { dx, dy, dw, dh };
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = `rgb(${top})`; ctx.fillRect(0, 0, W, dy + dh / 2);
    ctx.fillStyle = `rgb(${bot})`; ctx.fillRect(0, dy + dh / 2, W, H - dy - dh / 2);
    ctx.drawImage(im, dx, dy, dw, dh);
    if (!cover) {
      // feather the picture into the page so there is no visible frame
      const fz = Math.min(28, dh * 0.08);
      let g = ctx.createLinearGradient(0, dy, 0, dy + fz);
      g.addColorStop(0, `rgb(${top})`); g.addColorStop(1, `rgba(${top},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, dy - 1, W, fz + 1);
      g = ctx.createLinearGradient(0, dy + dh - fz, 0, dy + dh);
      g.addColorStop(0, `rgba(${bot},0)`); g.addColorStop(1, `rgb(${bot})`);
      ctx.fillStyle = g; ctx.fillRect(0, dy + dh - fz, W, fz + 1);
    }
    const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    root.classList.toggle("is-dark", lum(W / H < 1.2 ? bot : top) < 120);
    root.style.setProperty("--mf-top", `rgb(${top})`);
    root.style.setProperty("--mf-bot", `rgb(${bot})`);
  }

  function frameFor(t) { return Math.max(0, Math.min(FRAMES - 1, Math.round(t * FPS))); }
  // The words are tied to the film: each title is wiped in from left to right as its part
  // comes into view and wiped out as the camera moves on, and the block sits beside the part,
  // following it while it moves across the picture.
  const ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  const sm = (x) => x * x * (3 - 2 * x);
  let scrollS = 0;
  const pos = PARTS.map(() => null);
  let moving = false;
  function trackAt(t) {
    const f = Math.max(0, Math.min(FRAMES - 1, t * FPS)), a = Math.floor(f), b = Math.min(FRAMES - 1, a + 1), k = f - a;
    const v = [];
    for (let j = 0; j < 6; j++) v.push((TRACK[a * 6 + j] * (1 - k) + TRACK[b * 6 + j] * k) / 999);
    return v;
  }
  function updateCopy(dt) {
    const s = scrollS, portrait = W / H < 1.2, tr = box && trackAt(cur);
    moving = false;
    PARTS.forEach((p, i) => {
      const el = els[i], q = (s - p.s0) / p.w;
      let vin, vout;
      if (p.kind === "intro") { vin = 1; vout = 1 - ramp(q, 0.3, 0.48); }
      else { vin = ramp(q, 0.04, 0.26); vout = 1 - ramp(q, 0.76, 0.95); }
      const v = sm(Math.min(vin, vout));
      const leaving = vout < 1;
      el.style.setProperty("--v", v.toFixed(3));
      el.classList.toggle("is-leaving", leaving);
      el.style.visibility = v > 0.001 ? "visible" : "hidden";
      if (v <= 0.001) { pos[i] = null; return; }
      if (p.kind === "scene" || portrait || !tr) { el.style.transform = ""; if (el.dataset.w) { el.dataset.w = ""; el.style.width = ""; } return; }
      // The words rest in the quiet part of the picture and only drift a little with the camera.
      const m = Math.max(24, W * 0.05);
      const X = (n) => box.dx + n * box.dw, Y = (n) => box.dy + n * box.dh;
      const pl = PLACE[i], mid = trackAt(p.kind === "intro" ? 2 : (p.t[0] + p.t[1]) / 2);
      let ew = p.kind === "intro" ? Math.min(320, W * 0.22) : Math.min(330, W * 0.23);
      // when the words sit left of the subject, keep them clear of it
      if (pl[0] < mid[2]) {
        // the subject's left edge at its widest while the words are up
        const a = p.kind === "intro" ? 0 : p.t[0] + (p.t[1] - p.t[0]) * 0.15, b = p.kind === "intro" ? 4.3 : p.t[0] + (p.t[1] - p.t[0]) * 0.85;
        let x0 = 1;
        for (let k = 0; k <= 6; k++) x0 = Math.min(x0, trackAt(a + ((b - a) * k) / 6)[2]);
        ew = Math.max(170, Math.min(ew, X(x0) - Math.max(m, X(pl[0])) - Math.max(36, W * 0.04)));
      }
      if (el.dataset.w !== String(Math.round(ew))) { el.dataset.w = String(Math.round(ew)); el.style.width = `${Math.round(ew)}px`; }
      const eh = el.offsetHeight;
      const driftX = (tr[0] - mid[0]) * box.dw * 0.08, driftY = (tr[1] - mid[1]) * box.dh * 0.08 - (q - 0.5) * 14;
      let x = X(pl[0]) + driftX, y = Y(pl[1]) + driftY;
      x = Math.max(m, Math.min(W - m - ew, x));
      y = Math.max(H * 0.16, Math.min(H * 0.9 - eh, y));
      const o = pos[i];
      if (!o) pos[i] = [x, y];
      else {
        const k = 1 - Math.exp(-dt / 260);
        o[0] += (x - o[0]) * k; o[1] += (y - o[1]) * k;
        if (Math.abs(x - o[0]) > 0.5 || Math.abs(y - o[1]) > 0.5) moving = true;
      }
      el.style.transform = `translate3d(${pos[i][0].toFixed(1)}px,${pos[i][1].toFixed(1)}px,0)`;
    });
    // after the last scene the picture dissolves into the colour of the section that follows
    const kf = Math.max(0, Math.min(1, (s - TOTAL) / (TAIL + 0.6)));
    if (kf > 0 && !root.style.getPropertyValue("--mf-end")) {
      const nx = document.querySelector(".sc-measure") || document.querySelector("main");
      const bg = nx && getComputedStyle(nx).backgroundColor;
      root.style.setProperty("--mf-end", bg && bg !== "rgba(0, 0, 0, 0)" ? bg : "#fff");
    }
    fade.style.opacity = kf;
  }

  let raf = 0;
  function tick(now) {
    raf = 0;
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    cur += (target - cur) * (1 - Math.exp(-dt / 95));
    if (Math.abs(target - cur) < 0.004) cur = target;
    shown = frameFor(cur);
    draw(shown);
    updateCopy(dt);
    if (cur !== target || need || settling()) raf = requestAnimationFrame(tick);
    else last = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const settling = () => moving;
  function onScroll() {
    scrollS = scrollPos();
    target = timeAt(scrollS);
    kick();
  }

  // ---------- settle on the nearest part when scrolling stops ----------
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stops = PARTS.map((p) => (p.kind === "intro" ? 0 : (p.s0 + p.s1) / 2));
  let idle = 0, glide = 0, touching = false, lastY = window.scrollY, dir = 1;
  function settle() {
    if (reduce || touching || glide) return;
    const s = scrollPos();
    if (s < -0.02 || s > TOTAL - 0.05) return;
    let a = 0;
    for (let i = 0; i < stops.length; i++) if (stops[i] <= s + 0.001) a = i;
    const b = Math.min(stops.length - 1, a + 1);
    if (Math.abs(stops[a] - s) < 0.01 || a === b) return;
    const f = (s - stops[a]) / (stops[b] - stops[a]);
    const go = dir > 0 ? (f > 0.12 ? b : a) : f < 0.88 ? a : b;
    const y = sectionTop() + stops[go] * unit();
    const y0 = window.scrollY, dist = y - y0, t0 = performance.now();
    const dur = Math.min(1100, Math.max(380, 300 + Math.abs(dist) * 0.55));
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
      window.scrollTo({ top: y0 + dist * e, behavior: "instant" });
      lastY = window.scrollY;
      glide = k < 1 ? requestAnimationFrame(step) : 0;
    };
    glide = requestAnimationFrame(step);
  }
  const stopGlide = () => { if (glide) { cancelAnimationFrame(glide); glide = 0; } };
  window.addEventListener("scroll", () => {
    onScroll();
    if (glide) return;
    const y = window.scrollY;
    if (Math.abs(y - lastY) > 0.5) dir = y > lastY ? 1 : -1;
    lastY = y;
    clearTimeout(idle);
    idle = setTimeout(settle, 180);
  }, { passive: true });
  for (const ev of ["wheel", "keydown", "mousedown"]) window.addEventListener(ev, stopGlide, { passive: true });
  window.addEventListener("touchstart", () => { touching = true; stopGlide(); }, { passive: true });
  const release = () => { touching = false; clearTimeout(idle); idle = setTimeout(settle, 220); };
  window.addEventListener("touchend", release, { passive: true });
  window.addEventListener("touchcancel", release, { passive: true });
  window.addEventListener("resize", () => { resize(); onScroll(); });
  resize();
  onScroll();
})();
