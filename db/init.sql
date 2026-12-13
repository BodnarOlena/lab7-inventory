-- Виконується лише один раз: коли контейнер postgres стартує з ПОРОЖНІМ томом.
CREATE TABLE IF NOT EXISTS items (
    -- ідентифікатор формує база: 1, 2, 3...; ззовні його не можна задати
    id           INTEGER      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name         VARCHAR(100) NOT NULL
                 CHECK (btrim(name) <> ''),
    description  TEXT         NOT NULL DEFAULT ''
                 CHECK (char_length(description) <= 1000),
    -- фото лежить файлом на диску; у базі лише ім'я файлу і його MIME-тип
    photo_file   VARCHAR(64)  UNIQUE,
    photo_type   VARCHAR(20)
                 CHECK (photo_type IN ('image/jpeg', 'image/png', 'image/gif', 'image/webp')),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    -- або є і файл, і тип, або немає жодного
    CHECK ((photo_file IS NULL) = (photo_type IS NULL))
);