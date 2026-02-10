//Map setup
const map = L.map('map').setView([51.505, -0.09], 13); //london
const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);
 

//marker setup
const dateElement = document.getElementById("migration-focus-individual-time-current");
const markerMap = new Map();
const migrationDataMap = new Map();
const migrationDataProgress = new Map();
function markerList(comName, sciName, imageLink){
    this.comName = comName;
    this.sciName = sciName;
    this.imageLink = imageLink;
}
var markerId = 0; //keeps track of the overall 
var paused = false;
var browseMenuState = "browse";
var migrationFocusIndividual = 0;
var currentMigrationStudyId = 0;
var isChanging = false;
console.log("stuff and things4");

const studyDownloadUse = false;
const useLocalStudyData = false;


document.addEventListener(
    "keydown",
    (event) => {
      const keyName = event.key;
  
      if (keyName === "q") {
        // do not alert when only Control key is pressed.
        openBrowsePanel();
        return;
      }
    },
    false,
  );


async function openBrowsePanel(){

    if (document.getElementById("browse-panel").style.display == "none" || document.getElementById("browse-panel").style.display == ""){
        document.getElementById("browse-button").style.display = "none";
        document.getElementById("browse-panel").style.display = "block";
        if (window.screen.width <700){
            document.getElementById("browse-panel").style.width="100vw";
            document.getElementById("map").style.wdith="100vw";
        } else {
            document.getElementById("browse-panel").style.width="33vw";
            document.getElementById("map").style.wdith="67vw";
        }
        
        document.getElementById("migration-focus").style.display = "none";
        
    } else {
        document.getElementById("browse-button").style.display = "block";
        document.getElementById("browse-panel").style.display = "none";
        document.getElementById("browse-panel").style.width = "0";
        document.getElementById("map").style.width = "100vw";
    }
    if (browseMenuState == "browse"){
        goBackToBrowseList();
    } else if (browseMenuState == "migration"){
        goToMigrationList();
    }

}
document.getElementById("browse-button").addEventListener("click",openBrowsePanel, false);
document.getElementById("migration-focus-close").addEventListener("click",openBrowsePanel, false);
document.getElementById("migration-focus-time-slow").addEventListener("click", divideTime, false);
document.getElementById("migration-focus-time-fast").addEventListener("click", multiplyTime, false);
async function divideTime(){
    //0.00001 is the smallest
    if (document.getElementById("migration-focus-time").textContent != "0.00001"){
        document.getElementById("migration-focus-time").textContent = parseFloat(document.getElementById("migration-focus-time").textContent) / 10;
    }
    if (parseFloat(document.getElementById("migration-focus-time").textContent) >=10000000){
      document.getElementById("migration-focus-speed-alert").style.display = "block";
    } else {
      document.getElementById("migration-focus-speed-alert").style.display = "none";
    }
}
async function multiplyTime(){
    
    document.getElementById("migration-focus-time").textContent = parseFloat(document.getElementById("migration-focus-time").textContent) * 10;  
    if (parseFloat(document.getElementById("migration-focus-time").textContent) >=10000000){
      document.getElementById("migration-focus-speed-alert").style.display = "block";
    } else {
      document.getElementById("migration-focus-speed-alert").style.display = "none";
    }
}
var studyDownload;
async function getListJson(){
  await fetch("./movebank_data/list.json")
    .then(async (response) => response.json())
    .then(async (json)=>{
      studyDownload = json;
  })
}
async function checkExist(link){
    fetch(link)
    .then((check=>{
        if (!check.ok){
            
            return false;
        } else {
            return true;
        }
    }))
}
var migrationList;
async function getStudyList(){ //takes forever!
    if (studyDownloadUse == true){
        await getListJson();
        console.log(studyDownload);
        migrationList = studyDownload;
        for (var i=0; i<studyDownload.length; i++){
            const browseMigrationTitle = document.createElement("button");
            const browseMigrationTitleText = document.createTextNode(studyDownload[i].name);
            document.getElementById("migration-list-buttons").appendChild(browseMigrationTitle);
            browseMigrationTitle.appendChild(browseMigrationTitleText);
            browseMigrationTitle.setAttribute("data-id", studyDownload[i].id);
            browseMigrationTitle.setAttribute("data-sensor", studyDownload[i].sensor_type_ids);
                

        }
        document.getElementById("migration-loading").style.display = "none";
    } else {

        fetch("https://www.movebank.org/movebank/service/public/json?entity_type=study&i_have_download_access=true&suspend_license_terms=true")
        .then(async result => result.json())
        .then(async response => { 
            console.log(response);
            migrationList = response;
            for (var i=0; i<response.length; i++){
                const browseMigrationTitle = document.createElement("button");
                const browseMigrationTitleText = document.createTextNode(response[i].name);
                document.getElementById("migration-list-buttons").appendChild(browseMigrationTitle);
                browseMigrationTitle.appendChild(browseMigrationTitleText);
                browseMigrationTitle.setAttribute("data-id", response[i].id);
                browseMigrationTitle.setAttribute("data-sensor", response[i].sensor_type_ids);
                

            }
            document.getElementById("migration-loading").style.display = "none";
            
        })
    }
}
async function getStudyInfo(id, sensorType){
  var link;
  if (useLocalStudyData == false){
    link = "https://www.movebank.org/movebank/service/public/json?sensor_type=" + sensorType + "&minKmBetweenEvents=5&study_id=" + id;
  } else {
    link = "./movebank_data/studies/" + id + ".json";
  }
    document.getElementById("migration-focus-loading").textContent = "Waiting for api...";
    fetch(link)
    .then(async result => result.json())
    .then(async response => { 
        currentMigrationStudyId = id;
        migrationDataMap.set(id, response);
        document.getElementById("migration-focus-loading").textContent = "Api response recieved...";
        showMigrationIndividualInfo(response, 0);
        console.log(response);
    })
}
getStudyList();
async function previousIndividual(){
    if (migrationFocusIndividual > 0){
        migrationFocusIndividual--;
        showMigrationIndividualInfo(migrationDataMap.get(currentMigrationStudyId), migrationFocusIndividual);
    }
}
async function nextIndividual(){
    console.log(migrationFocusIndividual);
    if (migrationFocusIndividual < migrationDataMap.get(currentMigrationStudyId).individuals.length - 1){
        migrationFocusIndividual++;
        showMigrationIndividualInfo(migrationDataMap.get(currentMigrationStudyId), migrationFocusIndividual);
    }
}
document.getElementById("migration-focus-previous").addEventListener("click",previousIndividual,false);
document.getElementById("migration-focus-next").addEventListener("click",nextIndividual,false);
async function goToMigrationList(){
    document.getElementById("migration-list").style.display = "none";
    document.getElementById("migration-focus").style.display = "block";
    if (parseFloat(document.getElementById("migration-focus-time").textContent) >=10000000){
      document.getElementById("migration-focus-speed-alert").style.display = "block";
    } else {
      document.getElementById("migration-focus-speed-alert").style.display = "none";
    }
    document.getElementById("migration-focus-back").style.display = "block"; 
}
async function selectMigrationData(e){
    console.log(e.target.getAttribute("data-id"));
    console.log(e.target.getAttribute("data-sensor"));
    goToMigrationList();
    browseMenuState = "migration";
    document.getElementById("migration-focus-image").setAttribute("data-name", "");
    document.getElementById("migration-focus-image").setAttribute("src", "");
    document.getElementById("migration-focus-title").textContent = String(e.target.textContent);
    document.getElementById("migration-focus-id").textContent = "Study id: " + String(e.target.getAttribute("data-id"));
    document.getElementById("migration-focus-sensor").textContent = "Sensor type: " + e.target.getAttribute("data-sensor");
    if (e.target.getAttribute("data-sensor").includes("gps") == true){
      getStudyInfo(e.target.getAttribute("data-id"), "gps");
    } else if (e.target.getAttribute("data-sensor").includes("argos-doppler-shift") == true){
      getStudyInfo(e.target.getAttribute("data-id"), "argos-doppler-shift")
    } else {
      getStudyInfo(e.target.getAttribute("data-id"), e.target.getAttribute("data-sensor"));
    }
    
}   
document.getElementById("migration-list-buttons").addEventListener("click", selectMigrationData,false);


async function goBackToBrowseList(){
    browseMenuState = "browse";
    document.getElementById("migration-focus-loading").style.display = "block";
    document.getElementById("migration-focus-loading").textContent = "Loading...";
    document.getElementById("migration-focus-image").setAttribute("src","");
    document.getElementById("migration-list").style.display = "block";
    document.getElementById("migration-focus").style.display = "none";
    document.getElementById("migration-focus-back").style.display = "none"; 
    document.getElementById("migration-focus-title").textContent = "";
    document.getElementById("migration-focus-id").textContent = "";
    document.getElementById("migration-focus-sensor").textContent = "";
    document.getElementById("migration-focus-individual-number").textContent = "";
    document.getElementById("migration-focus-individual-id").textContent = "";
    document.getElementById("migration-focus-individual-species").textContent = "";
    document.getElementById("migration-focus-individual-time-start").textContent = "";
    document.getElementById("migration-focus-individual-time-end").textContent = "";
    document.getElementById("migration-focus-individual-time-current").textContent = "";
    migrationFocusIndividual = 0;
    currentMigrationStudyId = 0;
}
document.getElementById("migration-focus-back").addEventListener("click",goBackToBrowseList,false);
//1605798640
async function getRandomColor() { //https://stackoverflow.com/questions/1484506/random-color-generator
    var letters = '0123456789ABCDEF';
    var color = '#';
    for (var i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
}
async function showMigrationIndividualInfo(data, index){
    try{
        document.getElementById("migration-focus-loading").style.display = "none";
    } finally {
        if (document.getElementById("migration-focus-image").getAttribute("data-name") != String(data.individuals[index].individual_taxon_canonical_name)){
            getEolPage(1, String(data.individuals[index].individual_taxon_canonical_name), null, null, null, true);
            document.getElementById("migration-focus-image").setAttribute("data-name", String(data.individuals[index].individual_taxon_canonical_name));
            console.log("i");
        }
        
        document.getElementById("migration-focus-individual-number").textContent = "Individual number: " + String(index);
        document.getElementById("migration-focus-individual-id").textContent = "Individual id: " + String(data.individuals[index].individual_local_identifier);
        document.getElementById("migration-focus-individual-species").textContent = "Species: " + String(data.individuals[index].individual_taxon_canonical_name);
        var d = new Date(data.individuals[index].locations[0].timestamp);
        document.getElementById("migration-focus-individual-time-start").textContent = "Start: " + String(d.toUTCString());
        d = new Date(data.individuals[index].locations[data.individuals[index].locations.length - 1].timestamp);
        document.getElementById("migration-focus-individual-time-end").textContent = "End: " + String(d.toUTCString());
    }
}
//getStudyInfo(1605798640);
async function loadStaticGpsData(data, individual,endData,nextIndex){

  var isEnd = false;
  
  var max;
  
  const study = currentMigrationStudyId;
  const color = migrationDataProgress.get(individual)[0];
  const time = parseFloat(document.getElementById("migration-focus-time").textContent);
  const icon = L.divIcon({html: "<i class='fa fa-plane fa-2x' aria-hidden='true' motion-base='-48'></i>", iconSize: L.point(5, 5)});
  var going = false;
  var seqGroup;
  var dataCounter = -1;
  console.log("fadsfas");
  async function pause(){
    if (paused == false){
        seqGroup.motionPause();
        document.getElementById("migration-focus-pause").textContent = "Resume";
        paused = true;
    } else {
        seqGroup.motionResume();
        seqGroup.motionToggle();
        seqGroup.motionPause();
        document.getElementById("migration-focus-pause").textContent = "Pause";
        paused = false;
    }
    
  }
  async function stop(){
    seqGroup.motionStop();
  }
  async function eventTest(){
    dataCounter++
    if (study == currentMigrationStudyId && individual == migrationFocusIndividual){
      d = new Date(migrationDataMap.get(study).individuals[individual].locations[dataCounter].timestamp);
      dateElement.textContent = "Current date: " + d.toUTCString();
    }
      
      
  }
  
  async function startAllData(){
    if (endData.length > nextIndex){
        showStaticGpsData(endData,nextIndex,individual);

    }
  }

  async function nextData(){
    if (going == true){
        return;
    }
    going = true;
    console.log("start")
    var correctlyFormattedArray = [];
    var zoomArray = [];
    if (migrationDataProgress.get(individual)[1] + 500 < data.locations.length){
        max = migrationDataProgress.get(individual)[1] + 500;
    } else {
        max = data.locations.length - 1;
        isEnd = true;
        console.log("end");
    }
    
    console.log(migrationDataProgress);
    console.log(data.locations[0].location_lat);
    for (var i=migrationDataProgress.get(individual)[1]; i<max; i++){
        //console.log(data.locations[i+1].timestamp - data.locations[i].timestamp);  
        correctlyFormattedArray.push(L.motion.polyline([{"lat":data.locations[i].location_lat, "lng":data.locations[i].location_long},{"lat":data.locations[i+1].location_lat, "lng":data.locations[i+1].location_long}],{color:color},null,{removeOnEnd: true,icon: icon}).motionDuration((data.locations[i+1].timestamp - data.locations[i].timestamp)/time));
        zoomArray.push([data.locations[i].location_lat, data.locations[i].location_long]);
          //correctlyFormattedArray.push([data.locations[i].location_lat, data.locations[i].location_long]);
        
    }
    console.log(correctlyFormattedArray);
    console.log(zoomArray);
    migrationDataProgress.set(individual, [color,max])
    seqGroup = L.motion.seq(correctlyFormattedArray);
    seqGroup.addTo(map);
    if (migrationFocusIndividual == individual){
        map.fitBounds(zoomArray);

    }
    seqGroup.addEventListener(L.Motion.Event.Section, eventTest,false);//triggers every time there is a new line
    if (isEnd == false){
        seqGroup.addEventListener(L.Motion.Event.Ended, nextData, false);

    } else if (endData != null){
        seqGroup.addEventListener(L.Motion.Event.Ended, startAllData, false);
    }
    
    
    document.getElementById("migration-focus-pause").addEventListener("click",pause,false);
    document.getElementById("migration-focus-stop").addEventListener("click",stop,false);
    seqGroup.motionStart();
    going = false;
  }
  console.log("allal");
  nextData();
}

async function showStaticGpsData(startAllData=null,nextIndex=null,oldId=null){
    //const map_data_worker = new Worker("map_data_worker.js");
    document.getElementById("migration-focus-time").style.display = "block";
    dataCounter = -1;
    if (startAllData == null){
        migrationDataProgress.set(migrationFocusIndividual, [await getRandomColor(), 0])
        //const color = await getRandomColor()
        loadStaticGpsData(migrationDataMap.get(currentMigrationStudyId).individuals[migrationFocusIndividual],migrationFocusIndividual,null,null);    
    } else 
        console.log(startAllData);
        for (var i=0; i<startAllData[nextIndex].length; i++){
            console.log(startAllData);
            {let id = Math.random().toString(16).slice(2);
            migrationDataProgress.set(id,[await getRandomColor(),0]);
            console.log(startAllData[nextIndex][i]);
            if (oldId == null && i==0){
                loadStaticGpsData(startAllData[nextIndex][i],id,startAllData,nextIndex+1);
            } else if (i!=0){

                loadStaticGpsData(startAllData[nextIndex][i],id);
                
            } else if (oldId !=null && i==0) {
                migrationDataProgress.set(oldId,[migrationDataProgress.get(oldId)[0],0]);
                loadStaticGpsData(startAllData[nextIndex][i],oldId,startAllData,nextIndex+1);
            }
        }

        
    }
    
}

document.getElementById("migration-focus-start").addEventListener("click",showStaticGpsData,false);

async function quickSort(data){//google quicksort for explanation
  if (data.length <= 1){
    return data;
  } 
  const pivot = data[0];
  const left = [];
  const right = [];
  for (let i = 1; i < data.length; i++) {
    if (data[i].locations[0].timestamp < pivot.locations[0].timestamp){ 
      left.push(data[i]);
    } else {
      right.push(data[i])
    };
  }
  // ... sticks them together
  return [...await quickSort(left), pivot, ...await quickSort(right)];
}

async function organizeStartAllData(){
  var data = migrationDataMap.get(currentMigrationStudyId).individuals;
  console.log(data);
  var sortedData = await quickSort(data);
  console.log(sortedData);
  var numberCompleted = 0;
  var currentBase = -1;
  var officialArray = [];
  var d = false;

  while (numberCompleted<sortedData.length-1){
    currentBase++;
    console.log("current base:" + String(currentBase));
    var chopArray = await compareStartAllData(sortedData,currentBase,numberCompleted);
    
    //console.log(chopArray);
    if (chopArray[0].length == 1 && chopArray[0][0].length == 1 && currentBase !=numberCompleted){
        console.log(":(");
    } else if (chopArray[0].length == 1 && chopArray[0][0].length == 1 && currentBase == numberCompleted){
        console.log(":/");
        if (d==false){
            if (officialArray.length != 0){

                officialArray[officialArray.length - 1][officialArray[officialArray.length-1].length-1].push({
                    "timestamp": chopArray[0][0][0].timestamp,
                    "location_long": officialArray[officialArray.length - 1][officialArray[officialArray.length-1].length-1][officialArray[officialArray.length-1][officialArray[officialArray.length-1].length-1].length-1].location_long,
                    "location_lat":officialArray[officialArray.length - 1][officialArray[officialArray.length-1].length-1][officialArray[officialArray.length-1][officialArray[officialArray.length-1].length-1].length-1].location_lat
                })
                
            }
            officialArray.push(chopArray[0][0]);
            d = true;
        }

    } else {
        numberCompleted+=chopArray[1];
        console.log(":)")
        if (officialArray.length == 0){
            for (i=0; i<chopArray[0].length;i++){
                officialArray.push(chopArray[0][i]);
            }
            
        }

    }
    console.log(chopArray);
    console.log(officialArray);
    console.log(numberCompleted);
    console.log(sortedData.length);
  }
  console.log("????")
  showStaticGpsData(officialArray,0);

}
async function compareStartAllData(data,baseIndex,numberCompleted){

  console.log(data);
  
  var base = data[baseIndex];
  var chopArray = [[base]];
  var results;
  var timeLength;
  var last;
  var count = 0;
  var tempLast;
  console.log(numberCompleted)
  if (baseIndex == numberCompleted+1){
    numberCompleted++;

  }
  console.log(numberCompleted);
  for(var i = numberCompleted+1; i<data.length; i++){
    
    console.log("asd");
    if (base.locations[0].timestamp <= data[i].locations[0].timestamp && base.locations[base.locations.length-1].timestamp>=data[i].locations[0].timestamp){
      console.log("chop");
      last = chopArray[chopArray.length-1][0];
      //console.log(data[i].locations[0])
      results= await binarySearch(last.locations, data[i].locations[0].timestamp);
      console.log(results);
      count++;
      if (results[0]!=results[1]){
        timeLength = (last.locations[results[1]].timestamp - data[i].locations[0].timestamp) / (last.locations[results[1]].timestamp - last.locations[results[0]].timestamp);
        //console.log(timeLength);
        console.log(last.locations.length);
        
        //console.log(chopArray);
        
        if (results[0]!=0){
            
            //console.log(base.locations.slice(0,results[0]));
            
            //console.log(chopArray[chopArray.length-1][0].slice(0,results[0])); 
            console.log(chopArray[chopArray.length-1][0].locations.toSpliced(0,results[0]));
            chopArray[chopArray.length-1][0].locations=chopArray[chopArray.length-1][0].locations.toSpliced(0,results[0]);
        } else {
            //console.log(chopArray[chopArray.length-1][0].slice(0,1));
            chopArray[chopArray.length-1][0].locations=chopArray[chopArray.length-1][0].locations.toSpliced(0,1);
        }
        chopArray.push([]);

        
        chopArray[chopArray.length-1].push(last);
        
        console.log(last);
        chopArray[chopArray.length-1][0].locations = chopArray[chopArray.length-1][0].locations.toSpliced(results[1], last.length);

        chopArray[chopArray.length-1][0].locations.unshift({
            "timestamp": data[i].locations[0].timestamp,
            "location_long": ((1 - timeLength) * last.locations[results[0]].location_long)+(timeLength * last.locations[results[1]].location_long),
            "location_lat": ((1 - timeLength) * last.locations[results[0]].location_lat)+(timeLength * last.locations[results[1]].location_lat)
        }) //https://math.stackexchange.com/questions/563566/how-do-i-find-the-middle1-2-1-3-1-4-etc-of-a-line
        
        chopArray[chopArray.length-1].push(data[i]);
        
        console.log(last.locations.length);
        console.log(chopArray[0][0].locations);

        
        console.log(chopArray[0][0].locations);

        //chopArray[chopArray.length-2][0].locations.push(chopArray[chopArray.length-1][0][0]);
        console.log(chopArray);
      } else {
        chopArray.push([base.locations, data[i].locations]);
      }
     
      lastResults = results;
      //chopArray[1].push(base)
      //adfasdfasdfasdfasd
    }
  }
  console.log(chopArray)
  return [chopArray,count];
}
async function binarySearch(data, match){
    var start = 0;
    var end = data.length;
    var mid;
    var done = false;
    //console.log(data);
    //console.log(match);

    while( done==false){
        mid = Math.floor(((end-start)/2) + start)
        
        //console.log(start);
        //console.log(end);
        //console.log(mid);
        //console.log(match);
        //console.log(data[mid].timestamp);
        //console.log("agdagasd");
        if (match == data[mid].timestamp){
            //console.log(mid);
            return [mid,mid];
        } else if (match > data[mid].timestamp){
            
            if (match < data[mid + 1].timestamp){
                //console.log(mid);
                //console.log(mid+1);
                return [mid,mid+1];
            }
            start = mid;
        } else if (match < data[mid].timestamp){
            if (match > data[mid - 1].timestamp){
                //console.log(mid - 1);
                //console.log(mid);
                return [mid-1,mid];
            }
            end = mid;
        }
    }

}

document.getElementById("migration-focus-start-all").addEventListener("click",organizeStartAllData,false);

//this is to calculate the size of the screen
//Currently it doesn't work
async function degToRad(deg) {
    return deg * (Math.PI/180);
}
async function getDistance(lat1,lng1,lat2,lng2){
    const earthRadius = 6371; //radius in km
    var dLat = await degToRad(lat2-lat1);
    var dLng = await degToRad(lng2-lng1);
    const a = (Math.sin(dLat/2) * Math.sin(dLat/2)) + (((Math.cos(await degToRad(lat1)) * Math.cos(await degToRad(lat2))) * Math.sin(dLng/2)) * Math.sin(dLng/2));
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    const d = earthRadius * c; // Distance in km 
    //haversine formula
    //https://stackoverflow.com/questions/27928/calculate-distance-between-two-latitude-longitude-points-haversine-formula
    return d;
}

async function createEbirdMarker(birdsToAdd,markerId){//this function makes the marker, and extracts the bird data
    //console.log(birdsToAdd);
    var birdArrayData = []; //array to hold the data for each bird in the observation
    
    for (i = 0; i<birdsToAdd.length; i++){ //uses the above array to hold a object, markerlist and puts the bird data in that
        birdArrayData.push(new markerList(birdsToAdd[i].comName, birdsToAdd[i].sciName,null));
    }
    markerMap.set(markerId,birdArrayData);//puts the array in a map with the markerid as a way to access the data     
    var marker = L.marker([birdsToAdd[0].lat,birdsToAdd[0].lng]).addTo(map);//adds the marker to the map
            
    marker.bindPopup(await constructEbirdMarkerHtml(markerId, marker)).openPopup();//then it calls a function to generate the html for the popup
}

async function constructEbirdMarkerHtml(markerId, marker){ //this makes the html for the popups
    var markerHtml = "";
    for (i=0; i<markerMap.get(markerId).length; i++){
        if (markerMap.get(markerId)[i].comName != null){
            markerHtml = markerHtml + "<b>" + markerMap.get(markerId)[i].comName + "</b><br>";
        }
        if (markerMap.get(markerId)[i].sciName != null){
            markerHtml = markerHtml + "<i>" + markerMap.get(markerId)[i].sciName + "</i><br>";
        }
        if (markerMap.get(markerId)[i].imageLink != null){
            markerHtml = markerHtml + "<img width='100%' src='" + markerMap.get(markerId)[i].imageLink + "'></img><br>";
        } else { //tries to find an image if there isn't one there
            getEolPage(1, markerMap.get(markerId)[i].sciName, markerId, marker, i, false);
        }
    }
    return markerHtml.slice(0, -4);//removes the extra br at the end
}

//gets the page from eol
//api is really really slow
//look into if it's the async or the api itself
async function getEolPage(pageNumber, scientificName, markerId, marker, birdIndex, isBrowsePage){ //uses the eol api to look for a bird photo https://eol.org/docs/what-is-eol/classic-apis
    if (isBrowsePage == true || markerMap.get(markerId)[birdIndex].imageLink == null){ //makes sure that there isn't already an image, idk if this is needed but better safe than sorry
        fetch("https://eol.org/api/search/1.0.json?q="+scientificName.replaceAll(" ","")) //first we have to look up the scientifi name to find a page id to get an image from
        .then(async result => result.json())
        .then(async response => { 
            for (var i=0; i < response.results.length; i++){
                if (response.results[i].title.toLowerCase() == scientificName.toLowerCase()){ //checks for a name match
                    fetch("https://eol.org/api/pages/1.0/" + response.results[i].id + ".json?details=true&images_per_page=1")
                    .then (async imageResult => imageResult.json())
                    .then(async image => {
                        if (isBrowsePage == true){
                            try {
                                document.getElementById("migration-focus-image").setAttribute("src", image.taxonConcept.dataObjects[0].eolMediaURL);
                                document.getElementById("migration-focus-image").setAttribute("width", "100%");
                            } catch {
                                document.getElementById("migration-focus-image").setAttribute("src", "");
                            }
                            return;
                        } else if (markerMap.get(markerId)[birdIndex].imageLink == null || markerMap.get(markerId)[birdIndex].imageLink == ""){ //makes sure we haven't found an image already, def needed
                            //console.log(markerMap.get(markerId)[birdIndex].comName);
                            //console.log(markerId);
                            try { //if there are images, we save them
                                //console.log(image.taxonConcept.dataObjects[0].eolMediaURL);
                                markerMap.get(markerId)[birdIndex].imageLink = image.taxonConcept.dataObjects[0].eolMediaURL;
                                //console.log(markerMap.get(markerId)[birdIndex].imageLink);
                                marker.bindPopup(await constructEbirdMarkerHtml(markerId, marker));
                            } catch (error) { 
                                //console.log("no image results");
                                markerMap.get(markerId)[birdIndex].imageLink ="";                 
                            }
                            return;
                        }
                    })
                    if (isBrowsePage == false && markerMap.get(markerId)[birdIndex].imageLink != null && markerMap.get(markerId)[birdIndex].imageLink != ""){ //makes sure we haven't found an image while looping, def needed
                        return;
                    } else if (isBrowsePage == true && document.getElementById("migration-focus-image") != ""){
                        return;
                    }
                }
            }
            if (Math.ceil(response.totalResults / 50) > pageNumber){ //goes to the next page of search results if no luck (50 per page)
                getEolPage(pageNumber+1,scientificName, markerId,marker,birdIndex,false);
                return;
            }
            
        return;
        })
    }
}

