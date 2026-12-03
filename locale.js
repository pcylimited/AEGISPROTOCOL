'use strict';
(()=>{
const pairs=`AEGIS PROTOCOL · Tank workshop|神盾协议 · 战车工坊
AEGIS PROTOCOL|神盾协议
Workshop|工坊
Brain exchange|战术库
Local session|本地对局
Exchange connected|战术库已连接
Foundry Court|铸造厂
SEED|种子
Change seed|更换种子
AZURE STRIDER|蔚蓝行者
AMBER STRIDER|琥珀行者
Four-leg chassis|四足底盘
Isometric three-dimensional tank arena|等距视角三维战车竞技场
AZURE STRIDER model|蔚蓝行者模型
Rotate camera|旋转视角
Toggle zoom|切换缩放
Start duel|开始对局
Reset duel|重置对局
Advance one brain decision|前进一个决策步
Replay timeline|回放时间轴
Replay|回放
Decision trace|决策记录
Brain editor|战术编辑器
Load brain|载入战术
Open flow editor|打开流程编辑器
Priority rules|规则优先级
First match runs|执行首条符合条件的规则
Add rule|添加规则
AMBER STRIDER brain|琥珀行者战术
Brain flow|战术流程
Close without applying|关闭并放弃修改
Drag a chip onto the board. Select Yes or No, then its destination.|将芯片拖入画布。选择“是”或“否”，再选择目标芯片。
Chip settings|芯片设置
Step decision|单步执行
Run trace|运行调试
Pause trace|暂停调试
Apply brain|应用战术
Edit rule|编辑规则
When|条件
Compare|比较
Value|数值
Movement|移动
Stance|姿态
Delete|删除
Move rule up|上移规则
Move rule down|下移规则
Apply rule|应用规则
Close|关闭
Share a revision or challenge another walker.|分享战术版本，或挑战其他战车。
Brain name|战术名称
Export file|导出文件
Upload brain|上传战术
Use as rival|设为对手
Load into editor|载入编辑器
Publish upload|发布此战术
Uploaded brain loaded.|已载入上传的战术。
Choose a JSON brain exported from the arena.|请选择从竞技场导出的 JSON 战术文件。
Enter a brain name of 1–40 characters.|请输入 1 至 40 个字符的战术名称。
Preparing exchange…|正在连接战术库…
GitHub exchange|GitHub 战术库
Finish publishing on GitHub|前往 GitHub 完成发布
Copy this JSON into the GitHub issue body.|请将此 JSON 复制到 GitHub 议题正文。
Submit the issue on GitHub, then reopen the exchange to see your brain.|请在 GitHub 上提交议题，然后重新打开战术库查看你的战术。
More revisions|更多战术
GitHub gallery unavailable. Reopen the exchange to retry.|暂时无法访问 GitHub 战术库。请重新打开战术库重试。
Brain JSON|战术 JSON
Publish|发布
Published brains|已发布战术
Pursuer|追击型
Rusher|突击型
Kiter|游击型
Turtle|防守型
Ambusher|伏击型
Bait & punish|诱敌反击型
Custom|自定义
My HP|己方生命值
My ammo|己方弹药
My shield cells|己方护盾能量格
My shield charge %|己方护盾电量 %
Enemy HP|敌方生命值
Enemy ammo|敌方弹药
Enemy shield cells|敌方护盾能量格
My shield active|己方护盾已开启
My cannon ready|己方主炮就绪
Magazine empty|弹匣已空
Shell incoming|炮弹来袭
Enemy shield up|敌方护盾已开启
Enemy charge low|敌方护盾电量低
Enemy close|敌人在近处
Medium range|敌人在中距离
Enemy visible|发现敌人
Just blocked a shot|刚刚挡下炮弹
Hull below half|生命值低于一半
Cannon reloading|主炮装填中
Ring active|得分区已激活
Otherwise|其他情况
Approach|接近敌人
Reverse away|倒车拉开距离
Hold ground|原地待命
Search|搜索
Home supply|己方补给点
Neutral supply|中立补给点
Take cover|进入掩体
Peek out|探出掩体
Face enemy|面向敌人
Score ring|进入得分区
Hold fire|停火
Fire|开火
Shield|开启护盾
Flow actions|流程动作
From the diagram|来自流程图
This brain must fit within 36 chips.|战术最多可使用 36 枚芯片。
Brain saved. Ready for a new duel.|战术已保存，可以开始新对局。
Preset loaded.|已载入预设。
Live duel|对战中
Paused|已暂停
Ready|就绪
Rematch|再战一局
Resume|继续
Pause|暂停
Start the duel to inspect the first decision.|开始对局后可查看首个决策。
AZURE STRIDER wins|蔚蓝行者获胜
AMBER STRIDER wins|琥珀行者获胜
Victory|胜利
Defeat|战败
Opponent destroyed|敌方战车已被摧毁
Your tank was destroyed|己方战车已被摧毁
Both tanks destroyed|双方战车均被摧毁
Time limit reached|对局时间结束
Draw|平局
Holding fire|停火中
Shield active|护盾已开启
Shield raising|护盾展开中
Low charge|护盾电量不足
Reloading|装填中
No contact|未发现目标
Aligning|瞄准中
Barrel blocked by cover|炮口被掩体遮挡
Firing|正在开火
Cannon fired|主炮发射
shells left|发弹药剩余
Shield intercepted shell|护盾拦截炮弹
Hull hit|车体中弹
Resupplied|弹药补给完毕
Out of sight|目标不在视野内
Fallback|默认指令
Action chip|动作芯片
shield cells|护盾能量格
shells|发弹药
HP|生命
Blue|蓝方
Amber|橙方
Enemy|敌方
charge|电量
ring|得分
Challenge|挑战
chips|芯片
Server result verified|已核对服务器结果
Replay differs from server result.|回放与服务器结果不一致。
Open the included server to publish and challenge brains. File exchange works offline.|启动附带的服务器即可发布或挑战战术。离线时可通过文件交换战术。
No published revisions yet.|还没有已发布的战术。
Server duel ready. Playing the recorded opening.|服务器对局已就绪，正在播放回放。
Published an immutable revision.|已发布此战术的固定版本。
Select a brain file under 10 KB.|请选择小于 10 KB 的战术文件。
Invalid revision or chip budget.|战术版本无效或芯片超出预算。
Imported rival ready.|已载入对手。
Request failed|请求失败
Showing the decision at the current replay position.|正在显示当前回放位置的决策。
Highlighted chips show the last decision.|高亮芯片显示最近一次决策的路径。
Select the destination chip for YES.|请选择“是”分支的目标芯片。
Select the destination chip for NO.|请选择“否”分支的目标芯片。
Connect yes from|连接“是”分支，起点为
Connect no from|连接“否”分支，起点为
Yes goes to|“是”分支目标
No goes to|“否”分支目标
Set as start|设为起点
Remove chip|移除芯片
Stop|结束
Yes|是
No|否
Start|起点
Condition|条件
Action|动作
Own tank.|读取己方状态。
Visible opponents only.|仅可读取视野内的敌人。
Each cell represents up to 25 shield charge.|每格最多代表 25 点护盾电量。
Range|范围
Use between 1 and 36 chips.|请使用 1 至 36 枚芯片。
Invalid chip or position.|芯片或位置无效。
Choose a valid condition and threshold.|请选择有效的条件和阈值。
Choose a movement and stance.|请选择移动和姿态。
Set a start chip.|请设置起始芯片。
The program exceeds the 36-chip budget.|战术超过 36 枚芯片的上限。
Remove the cycle. Each decision must finish at an action.|请移除循环。每次决策都必须到达动作或结束分支。
A wire points to a missing chip.|连线指向不存在的芯片。
Connect or remove the unreachable chips.|请连接或移除无法到达的芯片。
Flow brain saved. Ready for a new duel.|流程战术已保存，可以开始新对局。
Graphics context interrupted. Reload to restore the arena.|图形渲染已中断，请刷新页面恢复竞技场。
3D rendering needs WebGL. Enable hardware acceleration and reopen the arena.|三维渲染需要 WebGL。请开启硬件加速后重新打开竞技场。`.split('\n').map(line=>line.split('|'));
const dict=new Map(pairs.map(([en,zh])=>[en.toLowerCase(),zh]));
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const matcher=new RegExp('(?<![A-Za-z])(?:'+pairs.map(p=>p[0]).sort((a,b)=>b.length-a.length).map(escape).join('|')+')(?![A-Za-z])','gi');
let language=navigator.language.toLowerCase().startsWith('zh')?'zh-CN':'en';
try{language=localStorage.getItem('circuit-language')||language}catch{}
const select=document.getElementById('language'),originals=new WeakMap(),attrOriginals=new WeakMap();
function translated(text){
 if(language!=='zh-CN')return text;
 const health=text.match(/^(AZURE STRIDER|AMBER STRIDER), (\d+) of 100 HP, (\d+) of 4 shells$/);
 if(health)return dict.get(health[1].toLowerCase())+'，生命 '+health[2]+'/100，弹药 '+health[3]+'/4';
 return text.replace(matcher,match=>dict.get(match.toLowerCase()));
}
function textNode(node){
 if(!node.parentElement||node.parentElement.closest('script,style,[translate="no"]'))return;
 const current=node.data,prev=originals.get(node),en=prev&&prev.rendered===current?prev.en:current;
 const rendered=translated(en);if(rendered!==current){originals.set(node,{en,rendered});node.data=rendered}
}
function attribute(el,key){
 const current=el.getAttribute(key);if(!current)return;
 let records=attrOriginals.get(el);const prev=records?.[key],en=prev?.rendered===current?prev.en:current,rendered=translated(en);
 if(rendered!==current){if(!records){records={};attrOriginals.set(el,records)}records[key]={en,rendered};el.setAttribute(key,rendered)}
}
function scan(node){
 if(node.nodeType===3){textNode(node);return}
 if(node.nodeType!==1||node.closest('script,style,[translate="no"]'))return;
 attribute(node,'aria-label');attribute(node,'title');
 for(const child of node.childNodes)scan(child);
}
const brainName=document.getElementById('brainName');
let defaultBrainName=true;
brainName.addEventListener('input',()=>{defaultBrainName=false});
function apply(){
 if(defaultBrainName)brainName.value=translated(brainName.defaultValue);
 select.value=language;document.documentElement.lang=language;scan(document.body);scan(document.querySelector('title'))}
select.onchange=()=>{language=select.value;try{localStorage.setItem('circuit-language',language)}catch{}apply()};
apply();
new MutationObserver(records=>{
 if(language!=='zh-CN')return;
 for(const r of records){
  if(r.type==='attributes')attribute(r.target,r.attributeName);
  else if(r.type==='characterData')textNode(r.target);
  else for(const n of r.addedNodes)scan(n);
 }
}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title']});
})();
