"""Original lines for the residents. Lines are dramatizations, never presented as quotations."""
# Speaker index, scene, caption, syllables, direction, initial seed
parts = [
 (1,'纺妇','您打哪儿来呀？这山路，可不好走。','nin da na r lai ya zhe shan lu ke bu hao zou','二十八岁的中国女子，清秀温婉，中音略轻，眼里含着笑。头回在村口见到生客，带着几分好奇，体贴地询问。',361),
 (2,'村中青年','咦，真有客人来啦！我去告诉大家。','yi zhen you ke ren lai la wo qu gao su da jia','二十八岁中国青年男子，中音明朗厚实，带着惊喜和笑意。刚发现有生客来村里，忍不住要去告诉乡亲。',139),
 (3,'女主人','刚做好的饭，趁热吃。别客气呀。','gang zuo hao de fan chen re chi bie ke qi ya','四十四岁的中国妇人，爽朗亲热的女中音，尾音柔软含笑。像家里来了客人，温柔亲切地招呼他吃饭。',682),
 (4,'邻翁','汉？你说的这个汉，我们竟没听说过。','han ni shuo de zhe ge han wo men jing mei ting shuo guo','六十五岁中国老汉，声音偏低，略带沙哑的颗粒感，先听到一个陌生的字，惊讶地反问，接着放慢语速，若有所思。',254),
 (5,'太守','你说，沿途都留了记号？来人，随他去找。','ni shuo yan tu dou liu le ji hao lai ren sui ta qu zhao','五十多岁中国男性，古装片中的郡守，男低音，沉稳磁性，吐字有分量。起初半信半疑，随后果断地吩咐部下，克制，不喊叫。',355),
 (6,'东卫','遵命。渔家，烦你带路。','zun ming yu jia fan ni dai lu','二十五岁的中国青年男子，习武之人，声音清亮利落，咬字短促，先恭敬领命，再礼貌地转向渔人。',711),
 (7,'西卫','天色还早，咱们这就动身吧。','tian se hai zao zan men zhe jiu dong shen ba','三十八岁中国男人，中低音，有些粗粝，声音厚实，沙哑有力，语气爽快干练，和同伴商量早些动身。',121),
 (8,'刘子骥','世间竟有这样的地方？我也想去看一看。','shi jian jing you zhe yang de di fang wo ye xiang qu kan yi kan','中国古装剧情片里五十八岁的儒雅书生，男中音，清瘦文雅，声音清朗，略带年长的气息。听到一件奇闻，欣喜神往，细细思量，心里充满期待。',242),
 (9,'寻路人','我记得就是这个山弯。怎么，没路了？','wo ji de jiu shi zhe ge shan wan zen me mei lu le','四十三岁的中国船夫，嗓音浑厚略沙哑，带一点南方口音，爬山有些喘，先嘀咕着确信方向，继而困惑地问，带一丝不安。',526),
 (10,'随从','沿着溪水找了几回，连个记号也没见着。','yan zhe xi shui zhao le ji hui lian ge ji hao ye mei jian zhao','二十岁的中国小伙，音色清澈少年感，音高偏高，有点儿累，语气无奈，和同行的人抱怨找不到路。',372),
 (11,'垂髫男童','你坐船来的？那，你见过多大的鱼呀？','ni zuo chuan lai de na ni jian guo duo da de yu ya','八岁中国小男孩的童声，稚气，音调偏高，活泼明亮，有点调皮，仰起脸，满心好奇地向大人发问。',431),
 (12,'垂髫女童','你瞧，这朵桃花，送给你！','ni qiao zhe duo tao hua song gei ni','六岁小女孩，天真烂漫的小朋友，稚嫩软糯的高音童声，普通话。开心地把刚捡到的桃花送给客人，有点害羞，带笑意。',171),
 (13,'采桑人','你看，这些嫩桑叶，蚕儿最爱吃了。','ni kan zhe xie nen sang ye can er zui ai chi le','三十五岁的中国女声，嗓音干净清脆，手脚麻利的乡村妇人，像在给路人看自己采的桑叶，语速稍快，亲切有活力。',822),
 (14,'樵夫','借过，借过！小心这捆柴。','jie guo jie guo xiao xin zhe kun chai','四十八岁的中国壮年樵夫，男低音，粗粝浑厚，气息重，背着一捆柴走山路，热心提醒行人让一让。',543),
 (15,'田间农人','顺着这条田埂走，就到村口了。','shun zhe zhe tiao tian geng zou jiu dao cun kou le','六十八岁中国老农，老年男声，浓厚朴实，有些沙哑，带一点南方乡音，歇下锄头，耐心地给人指路。',312),
 (16,'摘花人','你闻闻，风一吹，满篮子都是花香。','ni wen wen feng yi chui man lan zi dou shi hua xiang','二十二岁中国姑娘，年轻女声，温润清透，轻盈柔和，呼吸感，带着浅笑与路人分享刚闻到的花香，轻声交谈。',816),
 (17,'过桥的菜农','慢点，桥上滑。来，我给你让条道。','man dian qiao shang hua lai wo gei ni rang tiao dao','五十岁中国汉子，质朴随和，略带乡音，声线温暖厚实，带些笑意，桥上遇见客人，关切地提醒他。',571),
 (18,'白发阿婆','我像你这么大的时候啊，这桃树就开花了。','wo xiang ni zhe me da de shi hou a zhe tao shu jiu kai hua le','八十多岁中国老奶奶的女声，慈祥，嗓音明显苍老、松弛，微微颤抖，带一点气声。笑眯眯地跟人聊起年轻时候的事，语速舒缓。',367),
 (23,'溪边浣衣人','哎，水有点凉。你是从溪那头来的吧？','ai shui you dian liang ni shi cong xi na tou lai de ba','四十四岁的中国妇人，爽朗亲热的女中音，尾音柔软含笑。像家里来了客人，温柔亲切地招呼他。',682),
]
import re
for i,name,line,phones,direction,seed in parts:
    assert len(re.sub('[^一-龥]','',line))==len(phones.split()),(i,line)
lines={i:(line,phones,direction,seed) for i,name,line,phones,direction,seed in parts}
