import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";

const socket = io();

let myIndex = null;

socket.on("playerIndex", (index)=>{
    myIndex = index;
    initGames();
});

const bgScene = new THREE.Scene();
const loader = new THREE.TextureLoader();
const bgTexture = loader.load("/assets/juego background.png");
bgTexture.colorSpace = THREE.SRGBColorSpace;

bgScene.background = bgTexture;

const bgCamera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 1000);

const bgRenderer = new THREE.WebGLRenderer();
bgRenderer.setSize(window.innerWidth, window.innerHeight);
bgRenderer.domElement.style.position = "fixed";
bgRenderer.domElement.style.top = "0";
bgRenderer.domElement.style.left = "0";
bgRenderer.domElement.style.zIndex = "0";

document.body.appendChild(bgRenderer.domElement);

function renderBackground(){
    requestAnimationFrame(renderBackground);
    bgRenderer.render(bgScene, bgCamera);
}
renderBackground();

window.addEventListener("resize", ()=>{
    bgRenderer.setSize(window.innerWidth, window.innerHeight);
    bgCamera.aspect = window.innerWidth/window.innerHeight;
    bgCamera.updateProjectionMatrix();
});

function createTowerGame(containerId, color, isMine){

    const container = document.getElementById(containerId);

    const scene = new THREE.Scene();

    const width = 300;
    const height = 400;

    const camera = new THREE.PerspectiveCamera(75, width/height, 0.1, 1000);
    camera.position.set(0, 5, 10);

    const renderer = new THREE.WebGLRenderer({ alpha:true });
    renderer.setSize(width, height);
    renderer.domElement.style.position = "absolute";

    container.appendChild(renderer.domElement);

    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(5,10,5);
    scene.add(light);

    const tower = [];

    const base = new THREE.Mesh(
        new THREE.BoxGeometry(2,1,2),
        new THREE.MeshStandardMaterial({ color: 0x666666 })
    );
    base.position.y = -3;
    scene.add(base);
    tower.push(base);

    let currentBlock = null;

    function spawnBlock(){
        if(!isMine) return;

        const block = new THREE.Mesh(
            new THREE.BoxGeometry(2,1,2),
            new THREE.MeshStandardMaterial({ color })
        );

        block.position.y = tower.length - 3;
        block.position.x = -5;
        block.dir = 1;

        scene.add(block);
        currentBlock = block;
    }

    function update(){
        if(!isMine || !currentBlock) return;

        currentBlock.position.x += 0.06 * currentBlock.dir;

        if(currentBlock.position.x > 5 || currentBlock.position.x < -5){
            currentBlock.dir *= -1;
        }
    }

    function placeBlock(){
        if(!isMine || !currentBlock) return;

        const last = tower[tower.length - 1];
        const diff = Math.abs(currentBlock.position.x - last.position.x);

        if(diff < 1){
            currentBlock.position.x = last.position.x;
        } else {
            currentBlock.material.color.set(0xff0000);
        }

        tower.push(currentBlock);

        socket.emit("placeBlock", {
            player: myIndex,
            x: currentBlock.position.x,
            y: currentBlock.position.y
        });

        spawnBlock();
    }

    function addBlock(x, y){
        const block = new THREE.Mesh(
            new THREE.BoxGeometry(2,1,2),
            new THREE.MeshStandardMaterial({ color })
        );

        block.position.set(x, y, 0);
        scene.add(block);
        tower.push(block);
    }

    function loop(){
        requestAnimationFrame(loop);
        update();
        renderer.render(scene, camera);
    }

    loop();

    return { spawnBlock, placeBlock, addBlock };
}

let game1, game2;

function initGames(){

    game1 = createTowerGame("view1", 0xff4444, myIndex === 0);
    game2 = createTowerGame("view2", 0x4444ff, myIndex === 1);

    if(myIndex === 0){
        game1.spawnBlock();
    } else {
        game2.spawnBlock();
    }
}

document.addEventListener("keydown", (e)=>{
    if(e.code === "Space"){
        if(myIndex === 0){
            game1.placeBlock();
        } else if(myIndex === 1){
            game2.placeBlock();
        }
    }
});

socket.on("blockPlaced", (data)=>{
    if(data.player === 0){
        game1.addBlock(data.x, data.y);
    } else {
        game2.addBlock(data.x, data.y);
    }
});