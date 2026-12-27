(function(host){
'use strict';
const normalize=text=>String(text||'').toLowerCase().replace(/[^a-z0-9가-힣]/g,'');
const isKeyVisibility=text=>{const q=normalize(text);return /(키|버튼)/.test(q)&&/(안보|보이지않|안나|나오지않|없어|사라|숨겨|빈화면)/.test(q)&&!/(아이콘|글자|이름|단축키|f키|키보드|동작목록)/.test(q);};
const groups=[
['mobile',['휴대폰','휴대','핸드폰','핸폰','모바일','안드로이드','android','폰']],['pc',['pc','컴퓨터','컴터','피씨','윈도우','windows']],
['netflix',['넷플릭스','넷플','netflix']],['youtube',['유튜브','youtube']],['disney',['디즈니','disney']],['obs',['obs','오비에스']],['chzzk',['치지직','chzzk']],['twitch',['트위치','twitch']],
['macro',['매크로','메크로','macro']],['preset',['프리셋','프리셑']],['fkey',['f키','f1','f2','f3','f4','f5','f6','f7','f8','f9','f10','f11','f12','펑션']],['profile',['프로필','프로파일']],['favorites',['즐겨찾기','즐찾']],
['extension',['확장','익스텐션']],['browser',['브라우저','크롬','chrome','엣지','edge']],['update',['업데이트','업뎃','업데트']],['install',['설치','다운로드','압축']],['connect',['연결','연동','페어링','qr']],
['account',['로그인','회원가입','계정','이메일']],['plan',['플랜','요금제','유료','무료','결제']],['record',['녹화','레코딩']],['stop',['중지','종료','끄기','꺼','멈추','멈춰','정지']],['delay',['지연','딜레이','늦','느리']],['longpress',['길게','꾹','롱프레스']],
['fullscreen',['전체화면','풀스크린']],['seek',['앞으로','뒤로','초만큼']],['episode',['이전화','다음화','이전회','다음회','시즌','회차']],['copy',['복사','복붙','가져오기','불러오기']],['order',['순서','끌어서','드래그']],['name',['이름','명칭']],['icon',['아이콘']],['shortcut',['단축키','alt','알트']],['sync',['동기화','충돌']],
['count',['키추가','키수','키늘','키삭제','버튼추가']],['theme',['테마','배경','테두리','빛','색상']],['refresh',['새로고침']],['excel',['엑셀','excel']],['word',['워드','word']],['ppt',['파워포인트','powerpoint','ppt']],['streamer',['streamerbot','스트리머봇']],['iphone',['아이폰','iphone','ios']],['web',['웹리모컨','웹연결','사파리','safari']],['website',['웹사이트','사이트','주소','링크']],['save',['저장']],['test',['테스트','베타','정식']],['sound',['음량','볼륨','마이크','음소거']]
];
const tags=text=>new Set(groups.filter(([,values])=>values.some(v=>normalize(text).includes(normalize(v)))).map(([name])=>name));
const problem=text=>/안돼|안되|안됨|안됩|않|없|오류|실패|느리|늦|다릅|다르/.test(normalize(text));
const generic=new Set(['pc','mobile','connect','stop','name','save','account','order','copy']);
function isBasicKeyUsage(text){
 const q=normalize(text),topics=tags(text);
 return /(키|버튼)/.test(q)&&/(사용법|쓰는법|사용방법|어떻게|모르|뭐|무엇|뭔|처음)/.test(q)
  &&!/(키보드|프로그램|앱실행|안돼|안되|안됨|안열|오류|사라|안보)/.test(q)
  &&[...topics].every(topic=>['pc','mobile','iphone'].includes(topic));
}
function topicOverview(data,query){
 const q=normalize(query);
 // Unknown usage is not an execution failure. Specific tasks still use article retrieval.
 if(/안돼|안되|안됨|안보|안열|실패|오류|사라|느리|없어|작동안|반응없/.test(q))return null;
 const definition=/뭐|무엇|뭔|뜻|어떤기능/.test(q);
 if(!definition&&!/어떻게|사용법|사용방법|쓰는법|모르|처음/.test(q))return null;
 if(!definition&&/복사|복붙|삭제|이름|전환|순서|지연|녹화|중지|끄|꺼|몇초|추가|늘리|길게|꾹|표시|다음화|이전화/.test(q))return null;
 let matches=(data.topics||[]).map(topic=>({topic,aliases:[topic.title,...topic.aliases].map(normalize).filter(alias=>q.includes(alias))})).filter(m=>m.aliases.length);
 if(matches.length>1)matches=matches.filter(m=>m.topic.id!=='nuv');
 matches=matches.filter(m=>!matches.some(other=>other!==m&&m.aliases.every(alias=>other.aliases.some(longer=>longer.length>alias.length&&longer.includes(alias)))));
 if(!matches.length)return null;
 if(matches.length>1)return{status:'clarify',prompt:'어느 기능의 설명을 찾고 있나요?',choices:matches.map(m=>m.topic.title+' 사용법'),results:[]};
 const topic=matches[0].topic,ids=[topic.primary,...topic.sources.filter(id=>id!==topic.primary)];
 return{status:'found',intent:definition?'definition':'usage',topic,results:ids.map((id,i)=>({id,article:data.articles.find(a=>a.id===id),score:100-i})).filter(r=>r.article)};
}
// New features have multi-word controls that overlap the general help topics.
function featureMatches(data,q){
 const mobile=/휴대폰|핸드폰|스마트폰|모바일|안드로이드|android|폰/.test(q);
 const table=!/화살표|시간표|목표|발표/.test(q)&&/^표(?!시|준)|달력표|가계부|테이블|날짜별로기록|달력에서표|캘린더표|표(를|가|편집|수정|확인|보기|연결|작성|입력|저장|추가|만들|어떻게|사용|열기|보고|열어|내보내)|폰(에서|으로)?표$/.test(q);
 let first='';
 if(/로그인(이)?풀|로그인유지|토큰갱신/.test(q))first='28-4';
 else if(/앱별f키와보조키보드/.test(q))first='31-1';
 else if(/배너|베너|내광고센터|스폰서/.test(q))first='29-3';
 else if(/접근성|제한된설정/.test(q))first=/잠|안돼|안되|비활성|사용버튼|제한/.test(q)?'29-2':'29-1';
 else if(mobile&&/달력|캘린더/.test(q)&&!/위젯|일정/.test(q))first='28-1';
 else if(mobile&&table&&!/위젯/.test(q))first=/수정|편집|추가|저장|입력|변경/.test(q)?'28-2':'28-1';
 else if(mobile&&/건너|스킵|광고|오프닝|줄거리|다음화/.test(q))first=/넷플|netflix|줄거리|시리즈재생/.test(q)?'29-4':'29-1';
 else if(/위젯/.test(q))first=/배터리|잔량|환율|날씨|강수|미세먼지/.test(q)?'32-5':/프로필|일정|표의|위젯에표표시|오늘값|디데이|dday|가계부|보유금액/.test(q)?'32-3':/cpu|gpu|fps|클립보드|성능|핑|오디오|온도|메모리/.test(q)?'32-4':/프리셋|숨기|표시|단축키|위젯키|키로/.test(q)?'32-2':'32-1';
 else if(/보조키보드|키보드지정|키보드연결|키보드등록|키보드인식/.test(q))first=/오류|안돼|안되|안인식|드라이버|재시작|재부팅|멈/.test(q)?'31-4':/이름|끄기|켜기|연결키|해제키|끊기|전환/.test(q)?'31-3':'31-2';
 else if(/f키/.test(q)&&/앱별|앱마다|게임|크롬|우선|특정앱|프로그램별/.test(q))first='31-1';
 else if(/여러|두개|동시|모든|모두|2개/.test(q)&&/탭|유튜브|youtube|넷플릭스/.test(q)&&/유튜브|영상|넷플|치지직|건너|자동|광고|youtube/.test(q))first='30-2';
 else if(/이자|금리|연이율/.test(q))first='27-6';
 else if(table&&/행(을|추가|순서|이동|삭제)|같은날|줄추가|줄을추가/.test(q))first='26-2';
 else if(/복사|삭제/.test(q)&&table&&!/행|열/.test(q))first='26-3';
 else if(/열연결|열을연결|열끼리|열별합계/.test(q))first='27-4';
 else if(/항목별|수량|개수합|갯수|개수를합/.test(q))first='27-5';
 else if(/세이프박스|보유금액|보유액/.test(q))first='27-3';
 if(!first&&/달력에서표|캘린더표/.test(q)&&!/합계|지출|입력열|이자|내보내기|수량|명령어/.test(q))first='26-1';
 if(/건너|스킵|오프닝|줄거리|광고/.test(q)&&/유튜브|youtube|치지직|넷플|디즈니/.test(q)&&!first&&!/이전화|다음화|디버깅|방송|OBS|채팅/.test(q))first=mobile?'29-1':'30-1';
 const matched=data.articles.filter(a=>a.keywords).map(a=>{
   const matches=a.keywords.map(normalize).filter(k=>k&&q.includes(k)&&!(k.startsWith('표')&&/화살표|발표|시간표|목표/.test(q)));
   const score=(a.id==='guide-'+first?100:0)+Math.max(0,...matches.map(k=>k.length))*4+matches.length;
   return {id:a.id,article:a,score};
 }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score);
 if(!matched.length&&table)matched.push({id:'guide-26-1',article:data.articles.find(a=>a.id==='guide-26-1'),score:1});
 if(!matched.length||!matched[0].article)return null;
 if(!first&&matched[0].score<12&&/발표|목표|화살표|시간표/.test(q))return null;
 const main=matched[0].article;
 const related=data.articles.filter(a=>a.chapter===main.chapter&&!matched.some(x=>x.id===a.id)).map(article=>({id:article.id,article,score:0}));
 return {status:'found',results:[...matched,...related]};
}
function search(data,raw){
const query=String(raw||'').trim().slice(0,500),q=normalize(query),qt=tags(query);
if(!q)return{status:'empty',results:[]};
if(/날씨|환율/.test(q)&&/오늘|내일|지금|현재|알려/.test(q)&&!/위젯|nuv|설정|표시|추가|등록/.test(q))return {status:'none',results:[]};
const quick=/카카오뱅크|카뱅|엑셀|xlsx|중복후보/.test(q)?'26-6':/영수증|사진입력|거래내역|거래사진|표에사진|사진으로표|표사진/.test(q)?'26-5':/자동연장|포인트차감|포인트자동결제|자동결제포인트/.test(q)?'33-3':/이용권교환|이용권가격|포인트교환|포인트로|이용권연장/.test(q)?'33-2':/포인트|적립한도|적립하기/.test(q)?'33-1':/하단메뉴|하단탭|휴대폰탭|pc키패드|모바일메뉴/.test(q)?'34-1':null;
if(quick){const primary=data.articles.find(a=>a.id==='guide-'+quick);if(primary)return {status:'found',results:[primary,...data.articles.filter(a=>a.chapter===primary.chapter&&a!==primary)].map((article,i)=>({id:article.id,article,score:100-i}))};}
const screenTopic=/풍경|풍경시계|날씨지역/.test(q)?4:/화면사용자지정|숨긴메뉴|메뉴숨기|표숨기|화면배치편집/.test(q)?2:/동작검색|표열기키|키편집모드/.test(q)?3:/기존화면|새화면|화면과아이콘|앱아이콘변경|작업중심|키중심|간결하게|시작화면/.test(q)?1:0;
if(screenTopic){
 const article=data.articles.find(a=>a.id==='guide-2-screen-'+screenTopic);
 if(article)return{status:'found',results:[{id:article.id,article,score:100}]};
}
const current=featureMatches(data,q);if(current)return current;
if(isBasicKeyUsage(query))return{status:'found',intent:'usage',results:['guide-4-1','guide-5-1','guide-5-7','guide-4-2'].map((id,i)=>({id,article:data.articles.find(a=>a.id===id),score:100-i})).filter(r=>r.article)};
if(isKeyVisibility(query))return{status:'found',results:['guide-4-3','guide-6-1','guide-17-2','guide-17-4','guide-4-2'].map((id,i)=>({id,article:data.articles.find(a=>a.id===id),score:100-i})).filter(r=>r.article)};
// A generic launch failure is not evidence of an F-key problem.
if(/(앱|어플|프로그램|nuv)/.test(q)&&/(실행|열려)/.test(q)&&/(안돼|안되|안됨|안열려|않)/.test(q)&&!/(복사|프로필|매크로|f키)/.test(q)){
 if(/nuv자체|nuv앱/.test(q)&&!/(키로|키에|버튼)/.test(q))return search(data,'PC 설치 방법');
 if(/키로|키에|버튼/.test(q))return search(data,'프로그램 실행');
 return{status:'clarify',prompt:'어느 쪽이 실행되지 않나요?',choices:['NUV 자체가 안 열려요','NUV 키로 프로그램이 안 열려요'],results:[]};
}
// Everyday wording needs an explicit distinction between opening NUV and assigning a launch key.
const launch=/(실행|열기|여는|열어|켜기|켜요|켜나요|키는|켜는)/.test(q);
if(launch&&/(앱|어플|프로그램|nuv)/.test(q)&&!/(복사|프로필|매크로|오류|안돼|안되|안됨)/.test(q)){
 const own=/nuv|노브/.test(q)&&!/(키로|키에|버튼|지정|등록|다른)/.test(q);
 const assigned=/(키로|키에|버튼|지정|등록|다른|프로그램|여러|한번에|동시에)/.test(q);
 if(!own&&!assigned)return{status:'clarify',prompt:'어떤 앱 실행 방법을 찾나요?',choices:['NUV 앱 실행 방법','키로 다른 프로그램 실행'],results:[]};
 if(own)return search(data,qt.has('mobile')?'Android 설치 방법':'PC 설치 방법');
 if(assigned&&!q.includes('프로그램실행'))return search(data,/(여러|한번에|동시에)/.test(q)?'여러 프로그램 실행':'프로그램 실행');
}
if(qt.has('record')&&!qt.has('obs')&&!qt.has('macro'))return{status:'clarify',prompt:'어느 녹화를 말하나요?',choices:['OBS 녹화 제어','매크로 녹화 중지'],results:[]};
if(qt.has('connect')&&qt.size===1)return{status:'clarify',prompt:'무엇을 연결하려고 하나요?',choices:['휴대폰 PC 연결','브라우저 확장 연결','OBS 연결'],results:[]};
if(qt.has('episode')&&!['netflix','youtube','disney'].some(t=>qt.has(t)))return{status:'clarify',prompt:'어느 영상 서비스인가요?',choices:['넷플릭스 이전 화 다음 화','유튜브 다음 영상'],results:[]};
if(qt.size===0&&/^(키|버튼|설정|사용법|방법|도움말)(설정|방법|어떻게|하나요|해요|알려줘)*$/.test(q))return{status:'clarify',prompt:'어떤 설정을 찾고 있나요?',choices:['PC 키 설정 단축키','휴대폰 길게 눌러 키 설정','키 추가 삭제'],results:[]};
const overview=topicOverview(data,query);if(overview)return overview;
const words=query.toLowerCase().split(/[^a-z0-9가-힣]+/).map(w=>w.replace(/(에서는|에서|으로|하려면|하고|하는|하면|하려|하기|인가요|하나요|해요|이랑|랑|을|를|은|는|이|가|도)$/,'')).filter(w=>w.length>=2&&!/^(어떻게|왜|뭐|되|해|돼|안돼|안되|없어|알려|주세요|있어|좋아|방법|싶어|설정|사용|기능|문제|안됨|질문)/.test(w));
if(qt.size===0&&!words.length)return{status:'none',results:[]};
const results=data.articles.map(article=>{
const title=normalize(article.title),chapter=normalize(article.chapterTitle),body=normalize(article.lines.join(' ')),tt=tags(article.title),bt=tags(article.lines.join(' ')),ct=tags(article.chapterTitle);
let score=0,matched=0,specific=0,lexical=0;
qt.forEach(tag=>{const weight=generic.has(tag)?1:2;if(tt.has(tag)){score+=10*weight;matched++;if(!generic.has(tag))specific++;}else if(ct.has(tag)){score+=5*weight;matched++;if(!generic.has(tag))specific++;}else if(bt.has(tag)){score+=2*weight;matched++;if(!generic.has(tag))specific++;}else score-=generic.has(tag)?4:14;});
for(const word of new Set(words)){const term=normalize(word);if(title.includes(term)){score+=9;lexical++;}else if(chapter.includes(term)){score+=4;lexical++;}else if(body.includes(term)){score++;lexical++;}}
if(problem(query)){if(article.kind==='faq')score+=12;}else if(article.kind==='faq')score-=7;
if(qt.has('macro')&&qt.has('record')&&article.chapter===16&&title==='녹화')score+=30;
if(qt.has('mobile')&&qt.has('longpress')&&article.kind==='faq'&&title.includes('길게'))score+=30;
if(qt.has('update')&&tt.has('update'))score+=10;
if(qt.has('chzzk')&&(qt.has('connect')||qt.has('account')||/인증|권한/.test(q))&&article.id==='guide-13-2')score+=40;
if(qt.has('favorites')&&qt.has('order')&&title==='즐겨찾기관리')score+=16;
if(qt.has('preset')&&/몇초|안내|표시|시간/.test(q)&&title==='전환안내시간')score+=24;
if(q.includes('프로그램실행')&&title===(/(여러|한번에|동시에)/.test(q)?'여러프로그램실행':'프로그램실행')){score+=30;lexical+=2;}
const strong=[...qt].filter(t=>!generic.has(t));
const enough=qt.size?matched>=Math.ceil(qt.size*.5)&&(!strong.length||specific>0):lexical>=Math.min(2,words.length);
return{id:article.id,article,score,enough};
}).filter(r=>r.enough&&r.score>=14).sort((a,b)=>b.score-a.score);
return{status:results.length?'found':'none',results};
}
const api={search,normalize,isKeyVisibility};if(typeof module!=='undefined'&&module.exports)module.exports=api;else host.NUVHelpSearch=api;
})(typeof window!=='undefined'?window:globalThis);
