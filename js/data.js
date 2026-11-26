/* ==========================================================
   EDIT HERE — contact links + project content
   Leave a contact value empty ('') to hide that link.
   ========================================================== */
window.CONFIG = {
  email: '',            // e.g. 'arjun@example.com'
  phone: '',            // e.g. '+91 98xxxxxxxx'
  instagram: '',        // full URL
  linkedin: '',         // full URL
  github: ''            // full URL
};

window.PROJECTS = [
  {
    id: 'proximity',
    no: '01',
    title: 'Proximity Sentinel',
    short: 'Sound-based object detection with a trigger distance you dial in by hand.',
    tags: ['Arduino UNO', 'HC-SR04', 'Potentiometer', 'C++'],
    cover: 'assets/img/proximity-on.jpg',
    accent: '#c8ff3e',
    desc: 'A guard post made of sound. The HC-SR04 fires ultrasonic pings and times the echo to work out how far away things are. A potentiometer sets the alarm boundary on the fly — cross it and the alert LED snaps on. Both numbers stream live to the Serial Monitor for tuning.',
    steps: [
      ['Pulse', 'TRIG pin fires a 10 µs burst of 40 kHz ultrasound.'],
      ['Echo', 'ECHO pin stays HIGH for the round-trip time of flight.'],
      ['Compute', 'distance = duration × 0.034 / 2 → centimetres.'],
      ['Threshold', 'Potentiometer on A0 is mapped to a trigger distance.'],
      ['Act', 'distance < threshold → LED ON, and values are logged to Serial.']
    ],
    parts: ['Arduino UNO', 'HC-SR04 ultrasonic sensor', '10 kΩ potentiometer', 'LED + 220 Ω resistor', 'Breadboard & jumper wires'],
    media: [
      { type: 'video', src: 'assets/video/proximity-threshold.mp4', poster: 'assets/video/proximity-threshold.jpg', caption: 'Live test — LED reacts as the hand crosses the threshold' },
      { type: 'img', src: 'assets/img/proximity-on.jpg', caption: 'Object inside threshold → LED ON' },
      { type: 'img', src: 'assets/img/proximity-off.jpg', caption: 'Path clear → LED OFF' }
    ],
    code:
`const int trigPin = 9, echoPin = 10;
const int ledPin  = 7, potPin  = A0;

void setup() {
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(trigPin, LOW);  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH); delayMicroseconds(10);
  digitalWrite(trigPin, LOW);

  long  duration  = pulseIn(echoPin, HIGH);
  float distance  = duration * 0.034 / 2;
  int   threshold = map(analogRead(potPin), 0, 1023, 2, 30);

  digitalWrite(ledPin, distance < threshold ? HIGH : LOW);

  Serial.print("Distance: ");     Serial.print(distance);
  Serial.print(" cm  Threshold: "); Serial.print(threshold);
  Serial.println(" cm");
  delay(100);
}`
  },
  {
    id: 'ultrasonic',
    no: '02',
    title: 'Sonic Rangefinder',
    short: 'A tape measure with no tape — distance from echo time, logged live.',
    tags: ['HC-SR04', 'Serial Monitor', 'Time-of-flight'],
    cover: 'assets/img/ultrasonic-setup.jpg',
    accent: '#5ad1ff',
    desc: 'The groundwork behind the Sentinel. Echo time from the HC-SR04 is converted into centimetres and printed continuously over serial at 9600 baud — used to calibrate the sensor and learn where its range and accuracy start to fall off.',
    steps: [
      ['Trigger', 'Send a clean 10 µs HIGH pulse to the TRIG pin.'],
      ['Listen', 'pulseIn() measures how long ECHO stays HIGH.'],
      ['Convert', 'Speed of sound ≈ 0.034 cm/µs; divide by 2 for one way.'],
      ['Report', 'Print each reading to the Serial Monitor in real time.']
    ],
    parts: ['Arduino UNO', 'HC-SR04 ultrasonic sensor', 'Indicator LED', 'Breadboard & jumper wires', 'USB link to laptop'],
    media: [
      { type: 'video', src: 'assets/video/ultrasonic-serial.mp4', poster: 'assets/video/ultrasonic-serial.jpg', caption: 'Distance readings streaming to the Serial Monitor' },
      { type: 'img', src: 'assets/img/ultrasonic-setup.jpg', caption: 'Bench setup — UNO, breadboard and HC-SR04' }
    ],
    code:
`const int trigPin = 9, echoPin = 10;

void setup() {
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(trigPin, LOW);  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH); delayMicroseconds(10);
  digitalWrite(trigPin, LOW);

  long duration  = pulseIn(echoPin, HIGH);
  float distance = duration * 0.034 / 2;

  Serial.print("Distance: ");
  Serial.print(distance);
  Serial.println(" cm");
  delay(200);
}`
  },
  {
    id: 'dimmer',
    no: '03',
    title: 'Knob-to-Light Dimmer',
    short: 'Rotate the pot, sculpt the glow — analog in, PWM out.',
    tags: ['Analog Read', 'PWM', 'Potentiometer'],
    cover: 'assets/img/dimmer-side.jpg',
    accent: '#c8ff3e',
    desc: 'The potentiometer works as a voltage divider into the UNO\'s 10-bit ADC. That 0–1023 value is scaled to an 8-bit PWM duty cycle, so brightness tracks the knob smoothly — the exact idea behind fan regulators and motor speed controllers.',
    steps: [
      ['Divide', 'Potentiometer splits 5 V into a variable voltage.'],
      ['Read', 'analogRead(A0) samples it as 0–1023.'],
      ['Map', 'Scale to 0–255 with map() — or simply divide by 4.'],
      ['Modulate', 'analogWrite() on a ~ pin sets the PWM duty cycle → brightness.']
    ],
    parts: ['Arduino UNO', '10 kΩ potentiometer', 'LED + resistor', 'Breadboard & jumper wires'],
    media: [
      { type: 'img', src: 'assets/img/dimmer-side.jpg', caption: 'Dimmer rig wired and running' },
      { type: 'img', src: 'assets/img/dimmer-top.jpg', caption: 'Top view — pot to A0, LED on a PWM pin' }
    ],
    code:
`const int potPin = A0;
const int ledPin = 9;   // PWM-capable pin

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  int potValue   = analogRead(potPin);            // 0 – 1023
  int brightness = map(potValue, 0, 1023, 0, 255); // 0 – 255
  analogWrite(ledPin, brightness);
}`
  },
  {
    id: 'bargraph',
    no: '04',
    title: 'Four-Stage Light Meter',
    short: 'Turn up the input, watch the light bar climb stage by stage.',
    tags: ['Multi-LED', 'Analog Read', 'Logic'],
    cover: 'assets/img/bargraph-4led.jpg',
    accent: '#ffb000',
    desc: 'One analog reading, four thresholds. Each band switches on another LED, creating a level indicator — the same visual language as volume meters, fuel gauges and battery bars.',
    steps: [
      ['Read', 'analogRead() gives a value from 0 to 1023.'],
      ['Quantise', 'Map it to a level from 0 to 4.'],
      ['Drive', 'Loop over 4 LED pins — ON if index < level.'],
      ['Repeat', 'Runs continuously so the bar tracks the knob instantly.']
    ],
    parts: ['Arduino UNO', '10 kΩ potentiometer', '4 × LEDs (red / yellow)', '4 × resistors', 'Breadboard & jumper wires'],
    media: [
      { type: 'img', src: 'assets/img/bargraph-4led.jpg', caption: 'All four stages lit at full scale' },
      { type: 'img', src: 'assets/img/bargraph-pot.jpg', caption: 'Potentiometer driving the light bar' }
    ],
    code:
`const int potPin = A0;
const int leds[] = {2, 3, 4, 5};

void setup() {
  for (int i = 0; i < 4; i++) pinMode(leds[i], OUTPUT);
}

void loop() {
  int level = map(analogRead(potPin), 0, 1023, 0, 4);
  for (int i = 0; i < 4; i++) {
    digitalWrite(leds[i], i < level ? HIGH : LOW);
  }
}`
  },
  {
    id: 'sensor',
    no: '05',
    title: 'Sensor Reflex Circuit',
    short: 'Module in, light out — the shortest path from sensing to reacting.',
    tags: ['Digital Input', 'Sensor Module', 'Arduino UNO'],
    cover: 'assets/video/sensor-trigger.jpg',
    accent: '#5ad1ff',
    desc: 'A 4-pin sensor module is wired directly to the UNO. The board continuously reads the module\'s output and switches the on-board LED on pin 13 whenever the sensor is triggered — a minimal, wire-only build to understand digital inputs.',
    steps: [
      ['Power', 'Module powered from the UNO\'s 5 V and GND rails.'],
      ['Read', 'Module signal pin read with digitalRead().'],
      ['React', 'Pin 13 LED mirrors the sensor state instantly.']
    ],
    parts: ['Arduino UNO', '4-pin sensor module', 'Jumper wires', 'USB link to laptop'],
    media: [
      { type: 'video', src: 'assets/video/sensor-trigger.mp4', poster: 'assets/video/sensor-trigger.jpg', caption: 'On-board LED responding to the sensor' }
    ],
    code:
`const int sensorPin = 2;
const int ledPin    = 13;  // on-board LED

void setup() {
  pinMode(sensorPin, INPUT);
  pinMode(ledPin, OUTPUT);
}

void loop() {
  int state = digitalRead(sensorPin);
  digitalWrite(ledPin, state);
}`
  },
  {
    id: 'calculator',
    no: '06',
    title: 'Pocket Calculator App',
    short: 'An Android calculator assembled entirely from logic blocks.',
    tags: ['MIT App Inventor', 'Android', 'Block Logic'],
    cover: 'assets/img/calculator.jpg',
    accent: '#2bd94a',
    desc: 'A four-function Android calculator built in MIT App Inventor. Two text boxes take the numbers, four buttons run addition, subtraction, multiplication and division, and a label shows the result — all logic assembled with event-driven blocks.',
    steps: [
      ['Design', 'Screen1 laid out with 2 TextBoxes, a Label and 4 Buttons.'],
      ['Events', 'Each Button.Click block triggers its own operation.'],
      ['Compute', 'Read both TextBox values, apply + − × ÷.'],
      ['Display', 'Set Result.Text to the answer — instantly on-device.']
    ],
    parts: ['MIT App Inventor', 'Designer + Blocks editor', 'Android device / emulator'],
    media: [
      { type: 'img', src: 'assets/img/calculator.jpg', caption: 'App Inventor designer view — Calculator App on Screen1' }
    ],
    code:
`when BtnAdd.Click
  set Result.Text to  ( TextBox1.Text + TextBox2.Text )

when BtnSub.Click
  set Result.Text to  ( TextBox1.Text − TextBox2.Text )

when BtnMul.Click
  set Result.Text to  ( TextBox1.Text × TextBox2.Text )

when BtnDiv.Click
  set Result.Text to  ( TextBox1.Text ÷ TextBox2.Text )`
  }
];
