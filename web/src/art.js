function art(){
let c=$('canvas'),w=c.width=1480,h=c.height=570,x=c.getContext('2d'),seed=421,
rand=()=>((seed=seed*16807%2147483647)/2147483647),normal=()=>Math.sqrt(-2*Math.log(rand()))*Math.sin(6.28*rand())
for(let j=0;j<1100;j++){x.fillStyle='rgba(205,201,255,'+rand()*.43+')';x.fillRect(rand()*w,rand()*h,2,2)}
for(let [cx,cy,a,b,t,col] of [[304,220,167,95,-.6,'#a795ff'],[580,130,105,81,.4,'#49dccc'],[636,368,170,117,-.6,'#ff876e'],[915,212,140,95,.7,'#c08aff'],[1057,411,134,62,-.47,'#4ce6dd'],[1209,128,94,69,-.7,'#ffcc77'],[378,439,60,43,-.5,'#ffbf79'],[905,49,42,26,.4,'#ff87af'],[1337,266,55,37,.35,'#8176ff']]){
x.save();x.translate(cx,cy);x.rotate(t);let g=x.createRadialGradient(0,0,0,0,0,a*1.35);g.addColorStop(0,col+'55');g.addColorStop(1,col+'00');x.fillStyle=g;x.fillRect(-2*a,-2*a,4*a,4*a)
for(let j=0;j<a*b*.117;j++){let theta=rand()*6.28,r=Math.sqrt(rand())*(1+.13*Math.cos(3*theta+cx)+.11*Math.sin(theta*5))+.09*normal(),xx=Math.cos(theta)*r,yy=Math.sin(theta)*r+.32*xx*xx;x.globalAlpha=.36+.64*rand();x.fillStyle=rand()<.09?'#fff6f1':col;x.beginPath();x.arc(a*xx,b*yy,1.15+rand()*2.15,0,6.29);x.fill()}x.restore()}
}
