-- Run order: 4 of 4 (1_tables -> 2_functions -> 3_security -> 4_seed); queries.sql and structure.sql can run any time after step 4
-- ======================================================================
-- Demo data: real artists, invented students and activity.
-- Safe to re-run: the tables are emptied first.
-- Passwords are stored as werkzeug hashes. Demo logins:
--     admin@campus.kz   / admin12345
--     aruzhan@campus.kz / student12345
--     dias@campus.kz    / student12345
-- ======================================================================

-- RESTART IDENTITY starts the ids from 1 again, so the ids below are known
TRUNCATE reviews, registrations, events, users, categories RESTART IDENTITY CASCADE;

-- categories: 2 rows
INSERT INTO categories (name, description) VALUES
    ('Concerts', 'Live music on campus and in Almaty'),
    ('Sports', 'Games, runs and active days for students');

-- events: 8 rows (4 upcoming, 4 past)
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

-- users: 3 rows (1 admin, 2 students)
INSERT INTO users (username, email, password_hash, year_of_birth, about, role) VALUES
    ('admin', 'admin@campus.kz',
     'scrypt:32768:8:1$pzH2G51KLA8tPFNW$e8e6ac81666118de0db40834b62cf0b3cce1f1d5b233f86f061dbebe6a87cf31a29ae6379217d3e67559692e6999fe48229537c9859fd00ca73b49821622612e',
     2000, 'Site administrator.', 'admin'),
    ('aruzhan', 'aruzhan@campus.kz',
     'scrypt:32768:8:1$PS4XVc0klKm4JXVM$6cc9e28b9f67b499d78a0d493086325da56342b1368db773f4f113e09a6d4d9a1e4d96be4d854698a00beea75c4f433ec8ce276625b700315e0e102b4ecb56cc',
     2004, 'Second-year student, loves live music.', 'user'),
    ('dias', 'dias@campus.kz',
     'scrypt:32768:8:1$PS4XVc0klKm4JXVM$6cc9e28b9f67b499d78a0d493086325da56342b1368db773f4f113e09a6d4d9a1e4d96be4d854698a00beea75c4f433ec8ce276625b700315e0e102b4ecb56cc',
     2003, 'Plays basketball for the campus team.', 'user');

-- registrations: 5 rows
-- Users: 1 = admin, 2 = aruzhan, 3 = dias.
-- Events: 1 = The Neighbourhood, 5 = Tyomny Prince, 6 = Dora, 7 = Madk1d.
INSERT INTO registrations (user_id, event_id) VALUES
    (2, 5),
    (3, 5),
    (2, 6),
    (3, 7),
    (2, 1);

-- reviews: 3 rows (only past events can be reviewed)
INSERT INTO reviews (user_id, event_id, rating, text) VALUES
    (2, 5, 5, 'Amazing light show and great sound.'),
    (3, 5, 4, 'Good concert, the hall was a bit crowded.'),
    (2, 6, 5, 'Dora was fantastic, I knew every song.');
