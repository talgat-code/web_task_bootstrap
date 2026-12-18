-- Demo content. Users are created in database.py, because their
-- passwords must be hashed with Python first.

INSERT INTO categories (name, description) VALUES
    ('Concerts', 'Live music on campus and in Almaty'),
    ('Sports', 'Games, runs and active days for students');

INSERT INTO events (category_id, title, artist, description, programme, starts_at, duration,
                    place, address, price, age_limit, capacity, image) VALUES
(1, 'The Neighbourhood', 'The Neighbourhood',
 'The American alternative band from California brings its World Tour II to Almaty. Expect the moody guitar sound of songs like "Sweater Weather" under the open sky.',
 '18:00 - Gates open
19:00 - The Neighbourhood live
21:00 - End of the show',
 '2027-07-25 19:00', 120, 'Central Stadium', 'Almaty, 48 Abai Avenue', NULL, 12, 300,
 'assets/images/the-neighbourhood.webp'),

(1, 'JOJI', 'Joji',
 'Singer, songwriter and producer Joji performs in Kazakhstan for the first time as part of the SOLARIS world tour, with songs from four studio albums.',
 '18:00 - Gates open
19:00 - JOJI, SOLARIS Tour
21:00 - End of the show',
 '2027-08-06 19:00', 120, 'Spartak Stadium named after Mukhtar Auezov', 'Almaty', 45000, 12, 300,
 'assets/images/joji.webp'),

(2, 'Media Basket', NULL,
 'A lively exhibition game where basketball, music and online culture come together.',
 '15:00 - Welcome and team introductions
15:15 - Exhibition game, first half
15:45 - Shooting challenge and music break
16:00 - Exhibition game, second half',
 '2027-02-20 15:00', 90, 'Sports Hall, Almaty Campus', NULL, 0, 0, 120,
 'assets/images/media-basket.png'),

(2, 'Volleyball Day', NULL,
 'Learn the basic rules, warm up together and play friendly games in mixed student teams.',
 '10:00 - Meet the group and warm up
10:20 - Rules and basic skills
10:45 - Friendly team games
12:45 - Cool down',
 '2027-03-06 10:00', 180, 'Sports Court, Almaty Campus', NULL, 0, 0, 40,
 'assets/images/volleyball-day.jpeg'),

-- Past events: they can be reviewed, but not registered for
(1, 'Tyomny Prince Concert', 'Tyomny Prince',
 'A live set by Tyomny Prince with atmospheric lighting and a friendly student crowd.',
 '14:00 - Doors open
14:30 - Tyomny Prince live on stage
15:45 - Final tracks and closing',
 '2026-09-24 14:00', 120, 'Concert Hall, Almaty Campus', NULL, 14000, 0, 200,
 'assets/images/tyomny-prince.webp'),

(1, 'Dora Concert', 'Dora',
 'Catchy pop-rock, guitar music and heartfelt songs at a colourful campus concert.',
 '11:00 - Doors open
11:30 - Main live set
12:40 - Final songs and closing',
 '2026-09-26 11:00', 120, 'Concert Hall, Almaty Campus', NULL, 16000, 0, 200,
 'assets/images/dora.jpg'),

(1, 'Madk1d Concert', 'Madk1d',
 'A live hip-hop performance with energetic tracks, modern sound and a lively student atmosphere.',
 '18:00 - Doors open
18:40 - Madk1d live performance
20:00 - End of the concert',
 '2026-10-02 18:00', 120, 'Concert Hall, Almaty Campus', NULL, 20000, 0, 200,
 'assets/images/madk1d.jpg'),

(2, 'Almaty Marathon', NULL,
 'An active running event in Almaty with students and other runners, at your own pace.',
 '08:30 - Meet at the main gate
08:40 - Warm-up and route introduction
08:50 - Group run or walk',
 '2026-10-07 08:30', 90, 'Main Gate, Almaty Campus', NULL, 0, 0, 100,
 'assets/images/almaty-marathon.jpg');
