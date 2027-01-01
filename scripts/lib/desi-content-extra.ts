import type { DesiLanguageWord, DesiMemoryItem, DesiQuizQuestion } from './desi-content';

export interface DesiContentExtra {
  languages: Record<string, DesiLanguageWord[]>;
  quizzes: Record<string, DesiQuizQuestion[]>;
  memories: Record<string, DesiMemoryItem[]>;
}

export const DESI_CONTENT_EXTRA: DesiContentExtra = {
  languages: {
    hi: [
      { letter: 'ख', word: 'खरगोश', roman: 'khargosh', meaning: 'rabbit' },
      { letter: 'ड', word: 'डमरू', roman: 'damru', meaning: 'small drum' },
      { letter: 'ढ', word: 'ढोल', roman: 'dhol', meaning: 'drum' },
      { letter: 'थ', word: 'थाली', roman: 'thaali', meaning: 'plate' },
      { letter: 'ध', word: 'धनुष', roman: 'dhanush', meaning: 'bow' },
      { letter: 'श', word: 'शेर', roman: 'sher', meaning: 'lion' },
      { letter: 'फ', word: 'फूल', roman: 'phool', meaning: 'flower' },
      { letter: 'त', word: 'तितली', roman: 'titli', meaning: 'butterfly' },
    ],
    ta: [
      { letter: 'ஊ', word: 'ஊர்', roman: 'oor', meaning: 'town' },
      { letter: 'ஒ', word: 'ஒட்டகம்', roman: 'ottakam', meaning: 'camel' },
      { letter: 'ஓ', word: 'ஓணம்', roman: 'onam', meaning: 'harvest festival' },
      { letter: 'ஞ', word: 'ஞாயிறு', roman: 'gnaayiru', meaning: 'sun' },
      { letter: 'ட', word: 'டம்ளர்', roman: 'tumbler', meaning: 'glass' },
      { letter: 'க', word: 'குரங்கு', roman: 'kurangu', meaning: 'monkey' },
      { letter: 'ச', word: 'சிங்கம்', roman: 'singam', meaning: 'lion' },
      { letter: 'ப', word: 'பூ', roman: 'poo', meaning: 'flower' },
    ],
    te: [
      { letter: 'క', word: 'కుక్క', roman: 'kukka', meaning: 'dog' },
      { letter: 'ప', word: 'పిల్లి', roman: 'pilli', meaning: 'cat' },
      { letter: 'ప', word: 'పులి', roman: 'puli', meaning: 'tiger' },
      { letter: 'చ', word: 'చెట్టు', roman: 'chettu', meaning: 'tree' },
      { letter: 'న', word: 'నీళ్లు', roman: 'neellu', meaning: 'water' },
      { letter: 'ర', word: 'రైలు', roman: 'railu', meaning: 'train' },
      { letter: 'ప', word: 'పుస్తకం', roman: 'pustakam', meaning: 'book' },
      { letter: 'గ', word: 'గాలి', roman: 'gaali', meaning: 'wind' },
    ],
    kn: [
      { letter: 'ನ', word: 'ನಾಯಿ', roman: 'naayi', meaning: 'dog' },
      { letter: 'ಬ', word: 'ಬೆಕ್ಕು', roman: 'bekku', meaning: 'cat' },
      { letter: 'ಹ', word: 'ಹುಲಿ', roman: 'huli', meaning: 'tiger' },
      { letter: 'ಮ', word: 'ಮನೆ', roman: 'mane', meaning: 'house' },
      { letter: 'ನ', word: 'ನೀರು', roman: 'neeru', meaning: 'water' },
      { letter: 'ಹ', word: 'ಹಣ್ಣು', roman: 'hannu', meaning: 'fruit' },
      { letter: 'ಪ', word: 'ಪುಸ್ತಕ', roman: 'pustaka', meaning: 'book' },
      { letter: 'ರ', word: 'ರೈಲು', roman: 'railu', meaning: 'train' },
    ],
    ml: [
      { letter: 'പ', word: 'പട്ടി', roman: 'patti', meaning: 'dog' },
      { letter: 'പ', word: 'പൂച്ച', roman: 'poocha', meaning: 'cat' },
      { letter: 'ക', word: 'കുരങ്ങ്', roman: 'kurangu', meaning: 'monkey' },
      { letter: 'വ', word: 'വെള്ളം', roman: 'vellam', meaning: 'water' },
      { letter: 'പ', word: 'പുസ്തകം', roman: 'pusthakam', meaning: 'book' },
      { letter: 'ത', word: 'തീവണ്ടി', roman: 'theevandi', meaning: 'train' },
      { letter: 'മ', word: 'മഴ', roman: 'mazha', meaning: 'rain' },
      { letter: 'പ', word: 'പൂവ്', roman: 'poovu', meaning: 'flower' },
    ],
    bn: [
      { letter: 'ক', word: 'কুকুর', roman: 'kukur', meaning: 'dog' },
      { letter: 'ব', word: 'বিড়াল', roman: 'biral', meaning: 'cat' },
      { letter: 'ঘ', word: 'ঘোড়া', roman: 'ghora', meaning: 'horse' },
      { letter: 'জ', word: 'জল', roman: 'jol', meaning: 'water' },
      { letter: 'গ', word: 'গাছ', roman: 'gachh', meaning: 'tree' },
      { letter: 'ফ', word: 'ফুল', roman: 'phul', meaning: 'flower' },
      { letter: 'ম', word: 'মিষ্টি', roman: 'mishti', meaning: 'sweet' },
      { letter: 'র', word: 'রোজ', roman: 'roj', meaning: 'every day' },
    ],
    mr: [
      { letter: 'क', word: 'कुत्रा', roman: 'kutra', meaning: 'dog' },
      { letter: 'म', word: 'मांजर', roman: 'manjar', meaning: 'cat' },
      { letter: 'घ', word: 'घर', roman: 'ghar', meaning: 'house' },
      { letter: 'प', word: 'पाणी', roman: 'paani', meaning: 'water' },
      { letter: 'झ', word: 'झाड', roman: 'jhaad', meaning: 'tree' },
      { letter: 'फ', word: 'फूल', roman: 'phool', meaning: 'flower' },
      { letter: 'ग', word: 'गाडी', roman: 'gaadi', meaning: 'vehicle' },
      { letter: 'प', word: 'पुस्तक', roman: 'pustak', meaning: 'book' },
    ],
    gu: [
      { letter: 'ક', word: 'કૂતરો', roman: 'kutro', meaning: 'dog' },
      { letter: 'બ', word: 'બિલાડી', roman: 'bilaadi', meaning: 'cat' },
      { letter: 'ઘ', word: 'ઘોડો', roman: 'ghodo', meaning: 'horse' },
      { letter: 'ઘ', word: 'ઘર', roman: 'ghar', meaning: 'house' },
      { letter: 'પ', word: 'પાણી', roman: 'paani', meaning: 'water' },
      { letter: 'ઝ', word: 'ઝાડ', roman: 'jhaad', meaning: 'tree' },
      { letter: 'ફ', word: 'ફૂલ', roman: 'phool', meaning: 'flower' },
      { letter: 'પ', word: 'પુસ્તક', roman: 'pustak', meaning: 'book' },
    ],
    pa: [
      { letter: 'ਕ', word: 'ਕੁੱਤਾ', roman: 'kutta', meaning: 'dog' },
      { letter: 'ਬ', word: 'ਬਿੱਲੀ', roman: 'billi', meaning: 'cat' },
      { letter: 'ਘ', word: 'ਘੋੜਾ', roman: 'ghora', meaning: 'horse' },
      { letter: 'ਪ', word: 'ਪਾਣੀ', roman: 'paani', meaning: 'water' },
      { letter: 'ਰ', word: 'ਰੁੱਖ', roman: 'rukkh', meaning: 'tree' },
      { letter: 'ਫ', word: 'ਫੁੱਲ', roman: 'phull', meaning: 'flower' },
      { letter: 'ਸ', word: 'ਸਕੂਲ', roman: 'school', meaning: 'school' },
      { letter: 'ਕ', word: 'ਕਿਤਾਬ', roman: 'kitaab', meaning: 'book' },
    ],
    ur: [
      { letter: 'ک', word: 'کتا', roman: 'kutta', meaning: 'dog' },
      { letter: 'ب', word: 'بلی', roman: 'billi', meaning: 'cat' },
      { letter: 'گ', word: 'گھوڑا', roman: 'ghora', meaning: 'horse' },
      { letter: 'پ', word: 'پانی', roman: 'paani', meaning: 'water' },
      { letter: 'د', word: 'درخت', roman: 'darakht', meaning: 'tree' },
      { letter: 'پ', word: 'پھول', roman: 'phool', meaning: 'flower' },
      { letter: 'ک', word: 'کمرہ', roman: 'kamra', meaning: 'room' },
      { letter: 'خ', word: 'خوشی', roman: 'khushi', meaning: 'happiness' },
    ],
  },
  quizzes: {
    'states-capitals': [
      {
        q: 'What is the capital of Gujarat?',
        options: ['Gandhinagar', 'Ahmedabad', 'Surat', 'Vadodara'],
        answer: 0,
        note: 'Gandhinagar has been the capital of Gujarat since 1970.',
      },
      {
        q: 'What is the capital of Odisha?',
        options: ['Bhubaneswar', 'Cuttack', 'Puri', 'Rourkela'],
        answer: 0,
        note: 'Bhubaneswar is the capital of Odisha.',
      },
      {
        q: 'What is the capital of Punjab?',
        options: ['Chandigarh', 'Amritsar', 'Ludhiana', 'Jalandhar'],
        answer: 0,
        note: 'Chandigarh serves as the capital of Punjab and Haryana.',
      },
      {
        q: 'What is the capital of Assam?',
        options: ['Dispur', 'Guwahati', 'Dibrugarh', 'Silchar'],
        answer: 0,
        note: 'Dispur, a locality in Guwahati, is the capital of Assam.',
      },
    ],
    festivals: [
      {
        q: 'Which festival is celebrated by throwing coloured powder?',
        options: ['Holi', 'Diwali', 'Onam', 'Baisakhi'],
        answer: 0,
        note: 'Holi is known as the festival of colours.',
      },
      {
        q: 'Baisakhi is a harvest festival of which state?',
        options: ['Punjab', 'Kerala', 'Tamil Nadu', 'Odisha'],
        answer: 0,
        note: 'Baisakhi marks the harvest season in Punjab.',
      },
      {
        q: 'Which festival is famous for human pyramids that break a pot?',
        options: ['Dahi Handi', 'Pongal', 'Bihu', 'Hemis'],
        answer: 0,
        note: 'Dahi Handi is celebrated with human pyramids during Janmashtami.',
      },
      {
        q: 'Makar Sankranti is celebrated in January with which activity?',
        options: ['Kite flying', 'Boat racing', 'Pot breaking', 'Mask dancing'],
        answer: 0,
        note: 'Kite flying is a popular Makar Sankranti tradition in many states.',
      },
    ],
    monuments: [
      {
        q: 'The Gateway of India is in which city?',
        options: ['Mumbai', 'Kolkata', 'Chennai', 'Goa'],
        answer: 0,
        note: 'The Gateway of India stands on the waterfront in Mumbai.',
      },
      {
        q: 'The Red Fort is in which city?',
        options: ['Delhi', 'Agra', 'Jaipur', 'Lucknow'],
        answer: 0,
        note: 'The Red Fort is in Delhi and was a Mughal residence.',
      },
      {
        q: 'The Meenakshi Temple is in which city?',
        options: ['Madurai', 'Chennai', 'Coimbatore', 'Thanjavur'],
        answer: 0,
        note: 'The Meenakshi Temple is a famous temple in Madurai, Tamil Nadu.',
      },
      {
        q: 'The Victoria Memorial is in which city?',
        options: ['Kolkata', 'Mumbai', 'Delhi', 'Hyderabad'],
        answer: 0,
        note: 'The Victoria Memorial is a landmark in Kolkata.',
      },
    ],
    rivers: [
      {
        q: 'Which river is the longest in India?',
        options: ['Ganga', 'Godavari', 'Krishna', 'Narmada'],
        answer: 0,
        note: 'The Ganga is the longest river in India.',
      },
      {
        q: 'The Godavari is also known by which title?',
        options: ['Dakshin Ganga', 'Sorrow of Bengal', 'Tsangpo', 'Saryu'],
        answer: 0,
        note: 'The Godavari is called Dakshin Ganga because it is a major river of peninsular India.',
      },
      {
        q: 'Which river flows through Srinagar in Kashmir?',
        options: ['Jhelum', 'Chenab', 'Ravi', 'Beas'],
        answer: 0,
        note: 'The Jhelum flows through the Kashmir valley.',
      },
      {
        q: 'The Tehri Dam is built on which river?',
        options: ['Bhagirathi', 'Yamuna', 'Chambal', 'Kosi'],
        answer: 0,
        note: 'The Tehri Dam is on the Bhagirathi river in Uttarakhand.',
      },
    ],
    'classical-dances': [
      {
        q: 'Mohiniyattam comes from which state?',
        options: ['Kerala', 'Tamil Nadu', 'Karnataka', 'Andhra Pradesh'],
        answer: 0,
        note: 'Mohiniyattam is a classical dance of Kerala.',
      },
      {
        q: 'Manipuri dance comes from which state?',
        options: ['Manipur', 'Assam', 'Tripura', 'Nagaland'],
        answer: 0,
        note: 'Manipuri dance developed in Manipur.',
      },
      {
        q: 'Sattriya dance was developed in which state?',
        options: ['Assam', 'Odisha', 'West Bengal', 'Bihar'],
        answer: 0,
        note: 'Sattriya dance began in the sattras of Assam.',
      },
      {
        q: 'Which dance form is known for geometric movements and ankle bells in Tamil Nadu?',
        options: ['Bharatanatyam', 'Kathak', 'Garba', 'Bihu'],
        answer: 0,
        note: 'Bharatanatyam is a classical dance form from Tamil Nadu.',
      },
    ],
    'freedom-struggle': [
      {
        q: 'Who founded the Indian National Congress in 1885?',
        options: ['A. O. Hume', 'Mahatma Gandhi', 'Bal Gangadhar Tilak', 'Jawaharlal Nehru'],
        answer: 0,
        note: 'A. O. Hume, a British civil servant, helped found the Indian National Congress.',
      },
      {
        q: 'Which revolutionary is widely linked with the slogan “Inquilab Zindabad”?',
        options: ['Bhagat Singh', 'Mahatma Gandhi', 'Sardar Patel', 'Rajendra Prasad'],
        answer: 0,
        note: 'Bhagat Singh popularised the slogan Inquilab Zindabad.',
      },
      {
        q: 'Mahatma Gandhi began the Salt Satyagraha from which place?',
        options: ['Sabarmati Ashram', 'Champaran', 'Bardoli', 'Sevagram'],
        answer: 0,
        note: 'The Dandi March started from Sabarmati Ashram in 1930.',
      },
      {
        q: 'Who was the first Prime Minister of India?',
        options: ['Jawaharlal Nehru', 'Sardar Patel', 'Rajendra Prasad', 'Lal Bahadur Shastri'],
        answer: 0,
        note: 'Jawaharlal Nehru became the first Prime Minister of India in 1947.',
      },
    ],
    cricket: [
      {
        q: 'How many runs does a ball hit over the boundary rope without bouncing score?',
        options: ['Six', 'Four', 'Two', 'Five'],
        answer: 0,
        note: 'A ball that clears the boundary without bouncing scores six runs.',
      },
      {
        q: 'Which city hosted the 2011 Cricket World Cup final?',
        options: ['Mumbai', 'Delhi', 'Kolkata', 'Chennai'],
        answer: 0,
        note: 'The 2011 World Cup final was played at Wankhede Stadium in Mumbai.',
      },
      {
        q: 'How many overs can one bowler bowl in a One Day International?',
        options: ['10', '8', '12', '15'],
        answer: 0,
        note: 'A bowler can bowl at most 10 overs in a 50-over ODI.',
      },
      {
        q: 'Who was the first Indian to score 10,000 Test runs?',
        options: ['Sachin Tendulkar', 'Rahul Dravid', 'Sunil Gavaskar', 'VVS Laxman'],
        answer: 0,
        note: 'Sachin Tendulkar was the first Indian to reach 10,000 Test runs.',
      },
    ],
    'indian-food': [
      {
        q: 'Hyderabadi Biryani is named after a city in which state?',
        options: ['Telangana', 'Kerala', 'Punjab', 'Gujarat'],
        answer: 0,
        note: 'Hyderabad, famous for its biryani, is the capital of Telangana.',
      },
      {
        q: 'Which drink is made from tea leaves, milk, and spices?',
        options: ['Masala chai', 'Lassi', 'Nimbu pani', 'Sherbet'],
        answer: 0,
        note: 'Masala chai is brewed with tea leaves, milk, and spices.',
      },
      {
        q: 'Dal Baati Churma is a traditional dish of which state?',
        options: ['Rajasthan', 'Bihar', 'Odisha', 'Karnataka'],
        answer: 0,
        note: 'Dal Baati Churma is a well-known dish from Rajasthan.',
      },
      {
        q: 'Which food is made from fermented rice and urad dal batter?',
        options: ['Idli', 'Poha', 'Paratha', 'Samosa'],
        answer: 0,
        note: 'Idli is made by steaming a fermented rice and urad dal batter.',
      },
    ],
    'national-symbols': [
      {
        q: 'Which is the national heritage animal of India?',
        options: ['Indian elephant', 'Bengal tiger', 'Peacock', 'Lion'],
        answer: 0,
        note: 'The Indian elephant was declared the national heritage animal in 2010.',
      },
      {
        q: 'Which is the national river of India?',
        options: ['Ganga', 'Yamuna', 'Godavari', 'Narmada'],
        answer: 0,
        note: 'The Ganga was declared the national river of India in 2008.',
      },
      {
        q: 'Which is the national song of India?',
        options: ['Vande Mataram', 'Jana Gana Mana', 'Saare Jahan Se Achha', 'Jai Hind'],
        answer: 0,
        note: 'Vande Mataram is the national song of India.',
      },
      {
        q: 'How many spokes does the Ashoka Chakra have?',
        options: ['24', '12', '18', '32'],
        answer: 0,
        note: 'The Ashoka Chakra on the Indian flag has 24 spokes.',
      },
    ],
    geography: [
      {
        q: 'Which state has the longest coastline in India?',
        options: ['Gujarat', 'Tamil Nadu', 'Andhra Pradesh', 'Kerala'],
        answer: 0,
        note: 'Gujarat has the longest coastline of any Indian state.',
      },
      {
        q: 'Which city is known as the Pink City of India?',
        options: ['Jaipur', 'Jodhpur', 'Udaipur', 'Jaisalmer'],
        answer: 0,
        note: 'Jaipur is called the Pink City because of its old city buildings.',
      },
      {
        q: 'Which is the largest state of India by area?',
        options: ['Rajasthan', 'Madhya Pradesh', 'Maharashtra', 'Uttar Pradesh'],
        answer: 0,
        note: 'Rajasthan is the largest Indian state by land area.',
      },
      {
        q: 'The Brahmaputra flows through which Indian state?',
        options: ['Assam', 'Kerala', 'Rajasthan', 'Gujarat'],
        answer: 0,
        note: 'The Brahmaputra flows through Assam before entering Bangladesh.',
      },
    ],
    languages: [
      {
        q: 'Which language is written in the Odia script?',
        options: ['Odia', 'Punjabi', 'Kannada', 'Malayalam'],
        answer: 0,
        note: 'Odia is written in the Odia script.',
      },
      {
        q: 'Which language is the official language of Tamil Nadu?',
        options: ['Tamil', 'Telugu', 'Malayalam', 'Kannada'],
        answer: 0,
        note: 'Tamil is the official language of Tamil Nadu.',
      },
      {
        q: 'Which language is spoken mainly in Jammu and Kashmir?',
        options: ['Kashmiri', 'Konkani', 'Maithili', 'Santali'],
        answer: 0,
        note: 'Kashmiri is widely spoken in the Kashmir valley.',
      },
      {
        q: 'Which language is the official language of Goa?',
        options: ['Konkani', 'Tamil', 'Odia', 'Punjabi'],
        answer: 0,
        note: 'Konkani is the official language of Goa.',
      },
    ],
    'folk-arts': [
      {
        q: 'Mayurbhanj Chhau dance comes from which state?',
        options: ['Odisha', 'Kerala', 'Punjab', 'Gujarat'],
        answer: 0,
        note: 'Mayurbhanj Chhau is a folk dance style from Odisha.',
      },
      {
        q: 'Bhangra is a folk dance from which state?',
        options: ['Punjab', 'Gujarat', 'Assam', 'Kerala'],
        answer: 0,
        note: 'Bhangra is a popular folk dance of Punjab.',
      },
      {
        q: 'Garba is a folk dance from which state?',
        options: ['Gujarat', 'Rajasthan', 'Maharashtra', 'Tamil Nadu'],
        answer: 0,
        note: 'Garba is performed during Navratri in Gujarat.',
      },
      {
        q: 'Rajasthani string puppetry is known by which name?',
        options: ['Kathputli', 'Yakshagana', 'Tamasha', 'Bhavai'],
        answer: 0,
        note: 'Kathputli is the traditional string puppetry of Rajasthan.',
      },
    ],
    'space-india': [
      {
        q: 'Which is ISRO’s heaviest launch vehicle?',
        options: ['LVM3', 'PSLV', 'SSLV', 'RLV-TD'],
        answer: 0,
        note: 'LVM3 is ISRO’s most powerful launch vehicle.',
      },
      {
        q: 'Which Indian observatory studies X-rays from space?',
        options: ['AstroSat', 'Aditya-L1', 'Chandrayaan-2', 'INSAT-3D'],
        answer: 0,
        note: 'AstroSat is India’s first dedicated multi-wavelength space observatory.',
      },
      {
        q: 'Aditya-L1 is India’s first mission to study which object?',
        options: ['The Sun', 'Mars', 'Venus', 'Jupiter'],
        answer: 0,
        note: 'Aditya-L1 observes the Sun from a point about 1.5 million km from Earth.',
      },
      {
        q: 'Where is the Satish Dhawan Space Centre located?',
        options: ['Sriharikota', 'Thumba', 'Bengaluru', 'Balasore'],
        answer: 0,
        note: 'The Satish Dhawan Space Centre is on Sriharikota island in Andhra Pradesh.',
      },
    ],
    'ancient-india': [
      {
        q: 'Which dynasty built the Brihadeeswarar Temple at Thanjavur?',
        options: ['Chola dynasty', 'Maurya dynasty', 'Gupta dynasty', 'Mughal dynasty'],
        answer: 0,
        note: 'The Brihadeeswarar Temple was built by the Chola king Rajaraja I.',
      },
      {
        q: 'Who founded the Maurya Empire?',
        options: ['Chandragupta Maurya', 'Ashoka', 'Bindusara', 'Harsha'],
        answer: 0,
        note: 'Chandragupta Maurya founded the Maurya Empire around 322 BCE.',
      },
      {
        q: 'The Iron Pillar of Delhi was built during which dynasty?',
        options: ['Gupta dynasty', 'Maurya dynasty', 'Chola dynasty', 'Mughal dynasty'],
        answer: 0,
        note: 'The Iron Pillar of Delhi dates from the Gupta period.',
      },
      {
        q: 'Which ancient text is a collection of hymns to deities?',
        options: ['Rigveda', 'Arthashastra', 'Ramayana', 'Panchatantra'],
        answer: 0,
        note: 'The Rigveda is the oldest of the Vedas and contains hymns.',
      },
    ],
  },
  memories: {
    festivals: [
      { symbol: '✷', label: 'Gulal' },
      { symbol: '⁂', label: 'Rakhi' },
    ],
    spices: [
      { symbol: '❋', label: 'Kalonji' },
      { symbol: '❖', label: 'Saunf' },
    ],
    monuments: [
      { symbol: '♜', label: 'Gateway of India' },
      { symbol: '⌘', label: 'Meenakshi Temple' },
    ],
    dances: [
      { symbol: '✺', label: 'Mohiniyattam' },
      { symbol: '❉', label: 'Manipuri' },
    ],
    instruments: [
      { symbol: '◍', label: 'Shehnai' },
      { symbol: '♩', label: 'Ghatam' },
    ],
    states: [
      { symbol: '✚', label: 'West Bengal' },
      { symbol: '❖', label: 'Maharashtra' },
    ],
    foods: [
      { symbol: '◍', label: 'Dhokla' },
      { symbol: '✿', label: 'Biryani' },
    ],
    flowers: [
      { symbol: '❃', label: 'Kadamba' },
      { symbol: '✼', label: 'Lily' },
    ],
    wildlife: [
      { symbol: '♞', label: 'Lion' },
      { symbol: '❦', label: 'Great Hornbill' },
    ],
    freedom: [
      { symbol: '☸', label: 'Ashoka Chakra' },
      { symbol: '✹', label: 'Swaraj Flag' },
    ],
    languages: [
      { symbol: 'ਅ', label: 'Punjabi' },
      { symbol: 'અ', label: 'Gujarati' },
    ],
    cricket: [
      { symbol: '◧', label: 'Pads' },
      { symbol: '⌂', label: 'Stadium' },
    ],
  },
};
